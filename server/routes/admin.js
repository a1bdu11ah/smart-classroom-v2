import {Router} from 'express';import {randomBytes} from 'node:crypto';import QRCode from 'qrcode';import {db,hash} from '../db.js';import {fields,validate} from '../services/rules.js';
export const adminRoutes=Router();adminRoutes.use((req,res,next)=>req.user.role==='admin'?next():res.status(403).json({error:'Admin only'}));
import { attendance } from '../services/attendance.js';

adminRoutes.get('/attendance', (req, res) => {
  const report = attendance(db, req.query.date);
  if (!report) return res.status(400).json({ error: 'Invalid report date' });
  res.json(report);
});

adminRoutes.get('/data',(req,res)=>res.json({users:db.prepare('SELECT id,name,email,role,section FROM users').all(),courses:db.prepare('SELECT * FROM courses').all(),sections:db.prepare('SELECT * FROM sections').all()}));
adminRoutes.get('/qr/:id',async(req,res,next)=>{try{const r=db.prepare('SELECT code FROM rooms WHERE id=?').get(req.params.id);if(!r)return res.status(404).json({error:'Room not found'});res.json({code:r.code,image:await QRCode.toDataURL(r.code)})}catch(e){next(e)}});
adminRoutes.post('/sessions/:id/end',(req,res)=>{const x=db.prepare('UPDATE sessions SET ended=?,closed_by_admin=1 WHERE id=? AND ended IS NULL').run(new Date().toISOString(),req.params.id);res.status(x.changes?200:404).json(x.changes?{message:'Session closed by administrator'}:{error:'Active session not found'})});
function namedRecord(table, name) {
  const existing = db.prepare(`SELECT id,name FROM ${table} WHERE name=? COLLATE NOCASE ORDER BY name=? DESC LIMIT 1`).get(name, name);
  if (existing) return existing;
  const result = db.prepare(`INSERT INTO ${table}(name) VALUES(?)`).run(name);
  return { id: result.lastInsertRowid, name };
}

function writeClass(body, id = 0) {
    const old = id ? db.prepare('SELECT * FROM timetable WHERE id=?').get(id) : null;
    if (id && !old) throw Object.assign(Error('Class not found'), { status: 404 });
    const entry = { ...body, room_name: null, teacher_name: null };
    if (Object.hasOwn(entry, 'course')) {
      for (const key of ['course', 'room', 'teacher', 'section']) {
        if (typeof entry[key] !== 'string' || !entry[key].trim() || entry[key].length > 200) throw Error('Enter a valid ' + key);
        entry[key] = entry[key].trim();
      }
      entry.course_id = namedRecord('courses', entry.course).id;
      entry.section = namedRecord('sections', entry.section).name;
      const room = db.prepare('SELECT id FROM rooms WHERE name=? COLLATE NOCASE ORDER BY name=? DESC LIMIT 1').get(entry.room, entry.room);
      entry.room_id = room?.id ?? null;
      entry.room_name = entry.room;
      const teachers = db.prepare("SELECT id,name,email FROM users WHERE role='teacher' AND (name=? COLLATE NOCASE OR email=? COLLATE NOCASE)").all(entry.teacher, entry.teacher);
      const teacher = teachers.find(row => row.email.toLowerCase() === entry.teacher.toLowerCase())
        ?? teachers.find(row => row.id === old?.teacher_id) ?? teachers[0];
      if (teachers.length > 1 && teacher.id !== old?.teacher_id && teacher.email.toLowerCase() !== entry.teacher.toLowerCase()) throw Error('Several teachers share this name. Enter the teacher email.');
      entry.teacher_id = teacher?.id ?? null;
      entry.teacher_name = teacher?.name ?? entry.teacher;
    } else {
      entry.room_name = db.prepare('SELECT name FROM rooms WHERE id=?').get(entry.room_id ?? null)?.name ?? null;
      entry.teacher_name = db.prepare('SELECT name FROM users WHERE id=?').get(entry.teacher_id ?? null)?.name ?? null;
    }
    validate(db, 'timetable', entry, id);
    const columns = [...fields.timetable, 'room_name', 'teacher_name'];
    const values = columns.map(key => entry[key]);
    if (old) db.prepare(`UPDATE timetable SET ${columns.map(key => key + '=?').join(',')} WHERE id=?`).run(...values, id);
    else db.prepare(`INSERT INTO timetable (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`).run(...values);
}

function saveTimetable(req, res) {
  db.exec('BEGIN IMMEDIATE');
  try {
    writeClass(req.body, Number(req.params.id || 0));
    db.exec('COMMIT');
    res.json({ message: 'Timetable saved' });
  } catch (error) {
    db.exec('ROLLBACK');
    res.status(error.status || 400).json({ error: error.message });
  }
}
adminRoutes.post('/timetable/import', (req, res) => {
  const rows = req.body.rows;
  if (!Array.isArray(rows) || !rows.length || rows.length > 200) {
    return res.status(400).json({ error: 'Import between 1 and 200 classes at a time.' });
  }
  let index = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const row of rows) {
      writeClass(row);
      index++;
    }
    db.exec('COMMIT');
    res.json({ message: 'Classes imported' });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: 'Class ' + (index + 1) + ': ' + err.message });
  }
});
adminRoutes.post('/timetable', saveTimetable);
adminRoutes.put('/timetable/:id', saveTimetable);
function save(req,res){const t=req.params.table,id=Number(req.params.id||0);if(!Object.hasOwn(fields,t))return res.status(404).json({error:'Unknown resource'});try{const old=id?db.prepare(`SELECT * FROM ${t} WHERE id=?`).get(id):null;if(id&&!old)return res.status(404).json({error:'Record not found'});const b=validate(db,t,{...req.body},id);if(t==='users'){if(id===req.user.id&&b.role!=='admin')throw Error('Cannot change your own admin role');if(old&&old.role==='teacher'&&b.role!=='teacher'&&(db.prepare('SELECT id FROM timetable WHERE teacher_id=?').get(id)||db.prepare('SELECT id FROM sessions WHERE teacher_id=? AND ended IS NULL').get(id)))throw Error('Teacher has assigned classes or active sessions');b.password=b.password?hash(b.password):old.password;}if(t==='sections'&&old&&old.name!==b.name&&(db.prepare('SELECT id FROM users WHERE section=?').get(old.name)||db.prepare('SELECT id FROM timetable WHERE section=?').get(old.name)))throw Error('Section is in use');const cols=[...fields[t]];if(t==='rooms'&&!id){cols.push('code');b.code=randomBytes(18).toString('hex')}if(id)db.prepare(`UPDATE ${t} SET ${cols.map(k=>k+'=?').join(',')} WHERE id=?`).run(...cols.map(k=>b[k]??null),id);else db.prepare(`INSERT INTO ${t}(${cols.join(',')}) VALUES(${cols.map(()=>'?').join(',')})`).run(...cols.map(k=>b[k]??null));res.json({message:'Record saved'})}catch(e){res.status(400).json({error:e.message.includes('constraint failed')?'Record conflicts with existing data':e.message})}}
adminRoutes.post('/:table',save);adminRoutes.put('/:table/:id',save);
adminRoutes.delete('/:table/:id',(req,res)=>{const t=req.params.table,id=Number(req.params.id);if(!Object.hasOwn(fields,t))return res.status(404).json({error:'Unknown resource'});try{if(t==='users'&&id===req.user.id)throw Error('Cannot delete yourself');if(t==='sections'){const s=db.prepare('SELECT name FROM sections WHERE id=?').get(id);if(s&&(db.prepare('SELECT id FROM users WHERE section=?').get(s.name)||db.prepare('SELECT id FROM timetable WHERE section=?').get(s.name)))throw Error('Section is in use')}const x=db.prepare(`DELETE FROM ${t} WHERE id=?`).run(id);res.status(x.changes?200:404).json(x.changes?{message:'Deleted'}:{error:'Record not found'})}catch(e){res.status(409).json({error:'Cannot delete a record in use, or your own account'})}});
