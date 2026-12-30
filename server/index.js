import express from "express";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import { db, hash, verify } from "./db.js";
import { adminRoutes } from "./routes/admin.js";
import { campusTime } from "./services/rules.js";
import path from "node:path";
const app = express(),
  secret = process.env.JWT_SECRET || randomBytes(32).toString("hex");
app.use(express.json({ limit: "32kb" }));
const fail = (res, status, message) =>
  res.status(status).json({ error: message });
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const u = db
    .prepare("SELECT * FROM users WHERE email=?")
    .get(String(email).trim().toLowerCase());
  if (!u || !verify(String(password), u.password))
    return fail(res, 401, "Invalid credentials");
  const { password: _, ...user } = u;
  res.json({
    user,
    token: jwt.sign({ id: u.id }, secret, { expiresIn: "8h" }),
  });
});
app.use("/api", (req, res, next) => {
  try {
    const { id } = jwt.verify(req.headers.authorization?.split(" ")[1], secret);
    req.user = db
      .prepare("SELECT id,name,email,role,section FROM users WHERE id=?")
      .get(id);
    if (!req.user) throw Error();
    next();
  } catch {
    return fail(res, 401, "Please sign in");
  }
});
app.get("/api/rooms", (req, res) =>
  res.json(
    db
      .prepare(
        `SELECT r.id,r.name,r.building,r.floor,r.capacity,r.map_url,CASE WHEN s.id IS NULL THEN 'Available' ELSE 'Occupied' END status FROM rooms r LEFT JOIN sessions s ON r.id=s.room_id AND s.ended IS NULL ORDER BY r.name`,
      )
      .all(),
  ),
);
app.get("/api/timetable", (req, res) => {
  let sql =
    "SELECT t.*,c.name course,COALESCE(r.name,t.room_name) room,COALESCE(u.name,t.teacher_name) teacher FROM timetable t JOIN courses c ON c.id=t.course_id LEFT JOIN rooms r ON r.id=t.room_id LEFT JOIN users u ON u.id=t.teacher_id";
  let args = [];
  if (req.user.role === "teacher") {
    sql += " WHERE teacher_id=?";
    args = [req.user.id];
  }
  if (req.user.role === "student") {
    sql += " WHERE t.section=?";
    args = [req.user.section];
  }
  res.json(db.prepare(sql + " ORDER BY day,start").all(...args));
});
app.get("/api/session", (req, res) =>
  res.json(
    db
      .prepare(
        "SELECT s.*,r.name room FROM sessions s JOIN rooms r ON r.id=s.room_id WHERE teacher_id=? AND ended IS NULL",
      )
      .get(req.user.id) || null,
  ),
);
app.post("/api/scan", (req, res) => {
  if (req.user.role !== "teacher") return fail(res, 403, "Teacher only");
  const room = db
    .prepare("SELECT * FROM rooms WHERE code=?")
    .get(String(req.body.code).trim());
  if (!room) return fail(res, 404, "Unknown classroom QR");
  const active = db
    .prepare("SELECT * FROM sessions WHERE teacher_id=? AND ended IS NULL")
    .get(req.user.id);
  if (req.body.action === "end") {
    if (!active || active.room_id !== room.id)
      return fail(res, 409, "No matching active session");
    db.prepare("UPDATE sessions SET ended=? WHERE id=?").run(
      new Date().toISOString(),
      active.id,
    );
    return res.json({ message: "Session ended" });
  }
  if (req.body.action !== "start") return fail(res, 400, "Invalid action");
  if (active) return fail(res, 409, "End your active session first");
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (k) => parts.find((p) => p.type === k).value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    get("weekday"),
  );
  const time = get("hour") + ":" + get("minute");
  if (
    !db
      .prepare(
        "SELECT id FROM timetable WHERE teacher_id=? AND room_id=? AND day=? AND start<=? AND end>?",
      )
      .get(req.user.id, room.id, day, time, time)
  )
    return fail(res, 403, "No scheduled class in this room at this time");
  try {
    db.prepare(
      "INSERT INTO sessions(room_id,teacher_id,started) VALUES(?,?,?)",
    ).run(room.id, req.user.id, now.toISOString());
    res.json({ message: "Session started" });
  } catch {
    return fail(res, 409, "Room already occupied");
  }
});
app.use("/api/admin", adminRoutes);
app.get("/api/history", (req, res) =>
  res.json(
    db
      .prepare(
        `SELECT s.*,r.name room,u.name teacher FROM sessions s JOIN rooms r ON r.id=s.room_id JOIN users u ON u.id=s.teacher_id ${req.user.role === "admin" ? "" : "WHERE s.teacher_id=?"} ORDER BY s.started DESC LIMIT 200`,
      )
      .all(...(req.user.role === "admin" ? [] : [req.user.id])),
  ),
);
app.put("/api/profile", (req, res) => {
  const { name, currentPassword, newPassword } = req.body;
  const u = db.prepare("SELECT * FROM users WHERE id=?").get(req.user.id);
  if (typeof name !== "string" || !name.trim() || name.length > 200)
    return fail(res, 400, "Invalid name");
  if (
    newPassword &&
    (typeof newPassword !== "string" ||
      newPassword.length < 10 ||
      newPassword.length > 128 ||
      !verify(String(currentPassword), u.password))
  )
    return fail(res, 400, "Check current password and use 10–128 characters");
  db.prepare("UPDATE users SET name=?,password=? WHERE id=?").run(
    name.trim(),
    newPassword ? hash(newPassword) : u.password,
    u.id,
  );
  res.json({
    message: "Profile updated",
    user: { ...req.user, name: name.trim() },
  });
});
app.get("/api/reminders", (req, res) => {
  if (req.user.role !== "teacher") return res.json([]);
  const { day, time, date } = campusTime();
  const [h, m] = time.split(":").map(Number);
  return res.json(
    db
      .prepare(
        "SELECT t.id,t.start,c.name course,COALESCE(r.name,t.room_name) room FROM timetable t JOIN courses c ON c.id=t.course_id LEFT JOIN rooms r ON r.id=t.room_id WHERE teacher_id=? AND day=?",
      )
      .all(req.user.id, day)
      .filter((t) => {
        const [a, b] = t.start.split(":").map(Number);
        return a * 60 + b - h * 60 - m >= 0 && a * 60 + b - h * 60 - m <= 15;
      })
      .map((t) => ({ ...t, key: date + "-" + t.id })),
  );
});
app.use("/api", (req, res) => fail(res, 404, "Unknown endpoint"));
app.use("/mobile", express.static(path.resolve("mobile/build/web")));
app.use(express.static(path.resolve("client/dist")));
app.get("*", (req, res) =>
  res.sendFile(path.resolve("client/dist/index.html")),
);
app.use((err, req, res, next) => fail(res, 500, "Server error"));
app.listen(Number(process.env.PORT || 3001), () =>
  console.log("API on http://localhost:3001"),
);
