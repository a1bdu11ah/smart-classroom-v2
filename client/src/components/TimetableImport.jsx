import React, { useState } from 'react';
import { api } from '../api';
import { parsePages } from './parsePages';

export default function TimetableImport({ data, rooms, days, onSaved }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  async function analyze(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setRows([]);
    setBusy('Reading timetable…');
    try {
      const { readPages } = await import('./readPages');
      const pages = await readPages(file, setBusy);
      const parsed = parsePages(pages, {
        course: data.courses.map(c => c.name), section: data.sections.map(s => s.name),
        teacher: data.users.filter(u => u.role === 'teacher').map(u => u.name), room: rooms.map(r => r.name)
      });
      setRows(parsed);
      if (!parsed.length) setError('No class rows recognized. Try a clearer copy with one class per row and labeled columns.');
    } catch (err) {
      setError('Could not read the timetable. ' + err.message);
    } finally { setBusy(''); }
  }
  function update(index, field, value) {
    setRows(current => current.map((row, i) => i === index ? { ...row, [field]: value } : row));
  }
  async function save(event) {
    event.preventDefault();
    setBusy('Saving classes…');
    setError('');
    try {
      await api('/admin/timetable/import', 'POST', { rows: rows.map(({ source, ...fields }) => fields) });
      setRows([]);
      await onSaved();
    } catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  return <details className="timetable-import"><summary>Import timetable from PDF or image</summary>
    <label>Choose a timetable with one class per row
      <input type="file" accept=".pdf,image/png,image/jpeg,image/webp" disabled={!!busy} onChange={analyze} />
    </label>
    {busy && <p role="status">{busy}</p>}
    {error && <p role="alert">{error}</p>}
    {!!rows.length && <form onSubmit={save}><h2>Review {rows.length} recognized classes</h2>
      {rows.map((row, i) => <fieldset key={i} disabled={!!busy}><legend>Class {i + 1}</legend>
        <p>{row.source}</p><div className="formgrid">
          {['course','teacher','room','section','day','start','end'].map(field => <label key={field}>
            {field[0].toUpperCase() + field.slice(1)}
            {field === 'day' ? <select required value={row.day} onChange={e => update(i, field, e.target.value)}>
              <option value="">Select day</option>{days.map((d,n) => <option key={d} value={n}>{d}</option>)}
            </select> : <input required maxLength={200} type={['start','end'].includes(field) ? 'time' : 'text'}
              value={row[field]} onChange={e => update(i, field, e.target.value)} />}
          </label>)}</div>
          <button type="button" className="secondary" onClick={() => setRows(rows.filter((_, n) => n !== i))}>Remove class</button>
      </fieldset>)}
      <button disabled={!!busy}>Save reviewed classes</button>
    </form>}
  </details>;
}
