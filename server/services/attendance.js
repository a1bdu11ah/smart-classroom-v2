import { campusTime } from "./rules.js";

export function attendance(db, date, now = new Date()) {
  const today = campusTime(now);
  date ??= today.date;
  if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) return null;
  const midnight = new Date(date);
  if (isNaN(midnight) || midnight.toISOString().slice(0, 10) !== date) return null;
  const classes = db.prepare(`
    SELECT t.teacher_id,t.room_id,t.start,t.end,t.section,c.name course,
           COALESCE(u.name,t.teacher_name) teacher,COALESCE(r.name,t.room_name) room
    FROM timetable t JOIN courses c ON c.id=t.course_id
    LEFT JOIN users u ON u.id=t.teacher_id LEFT JOIN rooms r ON r.id=t.room_id
    WHERE t.day=? ORDER BY t.start,teacher`).all(midnight.getUTCDay());
  const from = Date.parse(date + "T00:00:00+05:00");
  const scans = db.prepare(`
    SELECT s.*,u.name teacher,r.name room FROM sessions s
    JOIN users u ON u.id=s.teacher_id JOIN rooms r ON r.id=s.room_id
    WHERE started>=? AND started<? ORDER BY started`)
    .all(new Date(from).toISOString(), new Date(from + 86400000).toISOString());
  const rows = [];
  for (const scan of scans) {
    const time = campusTime(new Date(scan.started)).time;
    const slot = classes.find(c => c.teacher_id === scan.teacher_id &&
      c.room_id === scan.room_id && c.start <= time && time < c.end);
    if (slot) slot.present = true;
    rows.push({ ...slot, ...scan, status: scan.ended ? "Present" : "In session" });
  }
  for (const slot of classes) {
    if (slot.present) continue;
    let status = "Awaiting scan";
    if (!slot.teacher_id || !slot.room_id) status = "Unlinked";
    else if (date < today.date || (date === today.date && today.time >= slot.end)) status = "No scan";
    else if (date > today.date || today.time < slot.start) status = "Upcoming";
    rows.push({ ...slot, status });
  }
  return { date, rows: rows.sort((a,b) => (a.start || "").localeCompare(b.start || "")) };
}
