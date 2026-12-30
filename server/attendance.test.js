import test from "node:test";
import assert from "node:assert/strict";
import { attendance } from "./services/attendance.js";

test("daily attendance matches room, teacher and Karachi time, retaining repeated visits", async () => {
  process.env.DB_PATH = ":memory:";
  const { db } = await import("./db.js");
  db.exec("UPDATE timetable SET day=1");
  const report = time => attendance(db, "2026-12-28", new Date("2026-12-28T"+time+":00+05:00")).rows;
  assert.equal(report("09:59")[0].status, "Upcoming");
  assert.equal(report("10:00")[0].status, "Awaiting scan");
  assert.equal(report("11:00")[0].status, "No scan");
  assert.equal(attendance(db, "2026-02-30"), null);
  db.exec(`INSERT INTO sessions(room_id,teacher_id,started,ended)
    VALUES(2,2,'2026-12-28T05:00:00.000Z','2026-12-28T05:02:00.000Z')`);
  assert.equal(report("11:00")[1].status, "No scan");
  db.exec(`INSERT INTO sessions(room_id,teacher_id,started,ended)
    VALUES(1,2,'2026-12-28T05:05:00.000Z','2026-12-28T05:20:00.000Z'),
          (1,2,'2026-12-28T05:25:00.000Z',NULL)`);
  assert.deepEqual(report("10:30").map(r => r.status), ["Present","Present","In session"]);
  db.close();
});
