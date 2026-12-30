import TimetableImport from './TimetableImport';
import React, { useState } from 'react';
import { api } from '../api';

export const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function Schedule({ rows, data, rooms = [], printable, onSaved, onDelete }) {
  const [day, setDay] = useState('all');
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const visible = rows.filter(row => day === 'all' || String(row.day) === day);

  function edit(row) {
    setError('');
    setDraft(row);
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const weekday = days.findIndex(name => name.toLowerCase() === values.weekday.trim().toLowerCase());
    if (weekday < 0) {
      setError('Enter a day from Sunday to Saturday.');
      return;
    }
    values.day = String(weekday);
    delete values.weekday;
    setSaving(true);
    setError('');
    try {
      await api(draft.id ? '/admin/timetable/' + draft.id : '/admin/timetable', draft.id ? 'PUT' : 'POST', values);
      setDraft(null);
      if (day !== 'all') setDay(values.day);
      await onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return <div className="panel tablewrap schedule">
    <div className="toolbar">
      <select aria-label="Filter day" value={day} onChange={e => setDay(e.target.value)}>
        <option value="all">All days</option>
        {days.map((name, index) => <option key={name} value={index}>{name}</option>)}
      </select>
      {data && <button disabled={saving} onClick={() => edit({})}>Add class</button>}
      {printable && <button className="secondary" onClick={() => window.print()}>Save as PDF</button>}
    </div>
    {data && <TimetableImport data={data} rooms={rooms} days={days} onSaved={async () => { setDay('all'); await onSaved(); }} />}
    {draft && <form key={draft.id ?? 'new'} className="schedule-form" onSubmit={save}>
      <h2>{draft.id ? 'Edit scheduled class' : 'Add scheduled class'}</h2>
      <div className="formgrid">
        <label>Course name<input name="course" list="schedule-course" defaultValue={draft.course} maxLength={200} required /></label>
        <label>Teacher name or email<input name="teacher" list="schedule-teacher" defaultValue={draft.teacher} maxLength={200} required /></label>
        <label>Room name<input name="room" list="schedule-room" defaultValue={draft.room} maxLength={200} required /></label>
        <label>Section<input name="section" list="schedule-section" defaultValue={draft.section} maxLength={200} required /></label>
        <label>Day<input name="weekday" list="schedule-weekday" defaultValue={days[draft.day]} placeholder="Monday" required /></label>
        <label>Start time<input type="time" name="start" defaultValue={draft.start} required /></label>
        <label>End time<input type="time" name="end" defaultValue={draft.end} required /></label>
      </div>
      <datalist id="schedule-course">{data.courses.map(c => <option key={c.id} value={c.name} />)}</datalist>
      <datalist id="schedule-teacher">{data.users.filter(u => u.role === 'teacher').map(u =>
        <option key={u.id} value={u.email}>{u.name}</option>)}</datalist>
      <datalist id="schedule-room">{rooms.map(r => <option key={r.id} value={r.name} />)}</datalist>
      <datalist id="schedule-section">{data.sections.map(s => <option key={s.id} value={s.name} />)}</datalist>
      <datalist id="schedule-weekday">{days.map(d => <option key={d} value={d} />)}</datalist>
      {error && <p role="alert">{error}</p>}
      <button disabled={saving}>{saving ? 'Saving…' : 'Save class'}</button>{' '}
      <button type="button" className="secondary" onClick={() => edit(null)} disabled={saving}>Cancel</button>
    </form>}
    {printable && <h2 className="print-title">Class-Sync · Class timetable · {day === 'all' ? 'All days' : days[day]}</h2>}
    <table>
      <thead><tr>{['Course', 'Day', 'Time', 'Room', 'Teacher', 'Section'].map(label => <th key={label}>{label}</th>)}
        {data && <th className="schedule-action">Actions</th>}</tr></thead>
      <tbody>{visible.map(row => <tr key={row.id}>
        <td>{row.course}</td><td>{days[row.day]}</td><td>{row.start} – {row.end}</td>
        <td>{row.room}</td><td>{row.teacher}</td><td>{row.section}</td>
        {data && <td className="schedule-action"><button className="secondary" disabled={saving}
          aria-label={'Edit ' + row.course + ' on ' + days[row.day]} onClick={() => edit(row)}>Edit</button>{onDelete && <> {' '}<button className="danger" disabled={saving} onClick={() => onDelete(row.id)}>Delete</button></>}</td>}
      </tr>)}</tbody>
    </table>
    {!visible.length && <p>No scheduled classes.</p>}
  </div>;
}