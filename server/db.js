import { campusTime } from "./services/rules.js";
import { DatabaseSync } from "node:sqlite";
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
mkdirSync("data", { recursive: true });
export const db = new DatabaseSync(
  process.env.DB_PATH || "data/classroom.sqlite",
);
db.exec(
  `PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL,role TEXT CHECK(role IN ('admin','teacher','student')) NOT NULL,section TEXT); CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL,building TEXT NOT NULL,floor INTEGER NOT NULL,capacity INTEGER CHECK(capacity>0),code TEXT UNIQUE NOT NULL); CREATE TABLE IF NOT EXISTS courses(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL); CREATE TABLE IF NOT EXISTS sections(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL); CREATE TABLE IF NOT EXISTS timetable(id INTEGER PRIMARY KEY,course_id INTEGER REFERENCES courses(id),room_id INTEGER REFERENCES rooms(id),teacher_id INTEGER REFERENCES users(id),section TEXT NOT NULL,day INTEGER CHECK(day BETWEEN 0 AND 6),start TEXT NOT NULL,end TEXT NOT NULL CHECK(end>start)); CREATE TABLE IF NOT EXISTS sessions(id INTEGER PRIMARY KEY,room_id INTEGER REFERENCES rooms(id),teacher_id INTEGER REFERENCES users(id),started TEXT NOT NULL,ended TEXT); CREATE UNIQUE INDEX IF NOT EXISTS one_room ON sessions(room_id) WHERE ended IS NULL; CREATE UNIQUE INDEX IF NOT EXISTS one_teacher ON sessions(teacher_id) WHERE ended IS NULL;`,
);
if (!db.prepare("PRAGMA table_info(rooms)").all().some(c => c.name === "map_url")) {
  db.exec("ALTER TABLE rooms ADD COLUMN map_url TEXT");
}
if (!db.prepare("PRAGMA table_info(sessions)").all().some(c => c.name === "closed_by_admin")) {
  db.exec("ALTER TABLE sessions ADD COLUMN closed_by_admin INTEGER DEFAULT 0");
}
db.exec("CREATE INDEX IF NOT EXISTS sessions_started ON sessions(started)");
const timetableColumns = db.prepare("PRAGMA table_info(timetable)").all();
for (const column of ["teacher_name", "room_name"]) {
  if (!timetableColumns.some((item) => item.name === column)) {
    db.exec("ALTER TABLE timetable ADD COLUMN " + column + " TEXT");
  }
}
export function hash(p) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(p, salt, 64).toString("hex");
}
export function verify(p, h) {
  const [s, k] = h.split(":");
  return timingSafeEqual(Buffer.from(k, "hex"), scryptSync(p, s, 64));
}
if (!db.prepare("SELECT id FROM users LIMIT 1").get()) {
  const insert = db.prepare(
    "INSERT INTO users(name,email,password,role,section) VALUES(?,?,?,?,?)",
  );
  for (const role of ["admin", "teacher", "student"])
    insert.run(
      role[0].toUpperCase() + role.slice(1) + " Demo",
      role + "@fym.test",
      hash("Demo12345!"),
      role,
      role === "student" ? "BSCS-6A" : null,
    );
  db.exec(
    "INSERT INTO sections(name) VALUES('BSCS-6A'); INSERT INTO courses(name) VALUES('Software Engineering'),('Database Systems');",
  );
  const room = db.prepare(
    "INSERT INTO rooms(name,building,floor,capacity,code) VALUES(?,?,?,?,?)",
  );
  for (const r of [
    ["A-101", "Academic Block", 1, 40],
    ["A-102", "Academic Block", 1, 50],
    ["B-201", "Science Block", 2, 35],
  ])
    room.run(...r, randomBytes(18).toString("hex"));
  db.prepare(
    "INSERT INTO timetable(course_id,room_id,teacher_id,section,day,start,end) VALUES(1,1,2,?,?,?,?)",
  ).run("BSCS-6A", campusTime().day, "10:00", "11:00");
}

// A timetable entry can predate the teacher's account. Email is an account
// identifier controlled by the admin, including after a teacher edits their profile.
db.exec(`
  UPDATE timetable AS t
  SET teacher_id = (SELECT id FROM users WHERE role='teacher' AND email=t.teacher_name COLLATE NOCASE)
  WHERE teacher_id IS NULL AND EXISTS (
    SELECT 1 FROM users WHERE role='teacher' AND email=t.teacher_name COLLATE NOCASE
  );
`);
db.exec(`
  CREATE TRIGGER IF NOT EXISTS link_timetable_teacher_on_insert
  AFTER INSERT ON users WHEN NEW.role='teacher'
  BEGIN
    UPDATE timetable SET teacher_id=NEW.id
    WHERE teacher_id IS NULL AND teacher_name=NEW.email COLLATE NOCASE;
  END;
`);
db.exec(`
  CREATE TRIGGER IF NOT EXISTS link_timetable_teacher_on_update
  AFTER UPDATE OF email, role ON users WHEN NEW.role='teacher'
  BEGIN
    UPDATE timetable SET teacher_id=NEW.id
    WHERE teacher_id IS NULL AND teacher_name=NEW.email COLLATE NOCASE;
  END;
`);
