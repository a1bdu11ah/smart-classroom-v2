export const fields = {
  rooms: ["name", "building", "floor", "capacity", "map_url"],
  courses: ["name"],
  sections: ["name"],
  users: ["name", "email", "role", "section", "password"],
  timetable: [
    "course_id",
    "room_id",
    "teacher_id",
    "section",
    "day",
    "start",
    "end",
  ],
};
export function campusTime(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Karachi",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return {
    day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday),
    time: p.hour + ":" + p.minute,
    date: p.year + "-" + p.month + "-" + p.day,
  };
}
export function validate(db, t, b, id = 0) {
  const required = (k) => {
    if (typeof b[k] !== "string" || !b[k].trim() || b[k].length > 200)
      throw Error("Invalid " + k);
    b[k] = b[k].trim();
  };
  const integer = (k, min, max) => {
    if (
      b[k] === "" ||
      b[k] == null ||
      !Number.isInteger(Number(b[k])) ||
      Number(b[k]) < min ||
      Number(b[k]) > max
    )
      throw Error("Invalid " + k);
    b[k] = Number(b[k]);
  };
  if (t !== "timetable") required("name");
  if (t === "rooms") {
    required("building");
    b.map_url = b.map_url?.trim() || null;
    if (b.map_url) {
      const url = new URL(b.map_url);
      const googleMap = ["google.com", "www.google.com"].includes(url.hostname) && url.pathname.startsWith("/maps");
      if (url.protocol !== "https:" || url.username || url.password || b.map_url.length > 2048 ||
          !(googleMap || ["maps.google.com", "maps.app.goo.gl"].includes(url.hostname))) {
        throw Error("Use a Google Maps share link");
      }
    }
    integer("floor", -5, 100);
    integer("capacity", 1, 10000);
  }
  if (t === "users") {
    required("email");
    b.email = b.email.toLowerCase();
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) ||
      !["admin", "teacher", "student"].includes(b.role)
    )
      throw Error("Invalid email or role");
    if (
      (!id || b.password) &&
      (typeof b.password !== "string" ||
        b.password.length < 10 ||
        b.password.length > 128)
    )
      throw Error("Password must have 10–128 characters");
    if (b.role === "student") {
      required("section");
      if (!db.prepare("SELECT id FROM sections WHERE name=?").get(b.section))
        throw Error("Unknown section");
    } else b.section = null;
  }
  if (t === "timetable") {
    integer("course_id", 1, Number.MAX_SAFE_INTEGER);
    for (const [key, label] of [
      ["room_id", "room_name"],
      ["teacher_id", "teacher_name"],
    ]) {
      if (b[key] == null) required(label);
      else integer(key, 1, Number.MAX_SAFE_INTEGER);
    }
    integer("day", 0, 6);
    required("section");
    if (!db.prepare("SELECT id FROM sections WHERE name=?").get(b.section))
      throw Error("Unknown section");
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.start) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.end) ||
      b.start >= b.end
    )
      throw Error("Invalid times");
    if (
      b.teacher_id != null &&
      !db
        .prepare("SELECT id FROM users WHERE id=? AND role='teacher'")
        .get(b.teacher_id)
    )
      throw Error("Invalid teacher");
    const conflict = db
      .prepare(
        `SELECT t.id FROM timetable t
 LEFT JOIN rooms r ON r.id=t.room_id LEFT JOIN users u ON u.id=t.teacher_id
 WHERE t.id<>? AND t.day=? AND t.start<? AND t.end>? AND (
 t.section=? COLLATE NOCASE OR t.room_id=? OR t.teacher_id=?
 OR ((t.room_id IS NULL OR ? IS NULL) AND COALESCE(r.name,t.room_name)=? COLLATE NOCASE)
 OR ((t.teacher_id IS NULL OR ? IS NULL) AND COALESCE(u.name,t.teacher_name)=? COLLATE NOCASE))`,
      )
      .get(
        id,
        b.day,
        b.end,
        b.start,
        b.section,
        b.room_id ?? null,
        b.teacher_id ?? null,
        b.room_id ?? null,
        b.room_name ?? null,
        b.teacher_id ?? null,
        b.teacher_name ?? null,
      );
    if (conflict) throw Error("Scheduling conflict");
  }
  return b;
}
