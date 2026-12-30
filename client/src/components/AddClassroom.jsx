import React, { useState } from 'react';
import { api } from '../api';

export default function AddClassroom({ room, onCreated }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function close() {
    setOpen(false);
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setError('');
    try {
      await api(room ? '/admin/rooms/' + room.id : '/admin/rooms', room ? 'PUT' : 'POST', values);
      close();
      await onCreated(values.name.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return <>
    <button type="button" aria-expanded={open} disabled={saving}
      onClick={() => open ? close() : setOpen(true)} className={room ? 'secondary' : undefined}>{room ? 'Edit classroom' : 'Add classroom'}</button>
    {open && <form className="panel classroom-form" onSubmit={submit}>
      <h2>{room ? 'Edit classroom' : 'New classroom'}</h2>
      <div className="formgrid">
        <label>Classroom name<input name="name" defaultValue={room?.name ?? ''} maxLength={200} required autoFocus /></label>
        <label>Building<input name="building" defaultValue={room?.building ?? ''} maxLength={200} required /></label>
        <label>Floor<input name="floor" defaultValue={room?.floor ?? ''} type="number" min="-5" max="100" required /></label>
        <label>Google Maps link (optional)<input type="url" name="map_url" defaultValue={room?.map_url ?? ''} placeholder="Paste a shared pin" /></label>
        <label>Capacity<input name="capacity" defaultValue={room?.capacity ?? ''} type="number" min="1" max="10000" required /></label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button disabled={saving}>{saving ? 'Saving…' : 'Save classroom'}</button>{' '}
      <button type="button" className="secondary" onClick={close} disabled={saving}>Cancel</button>
    </form>}
  </>;
}
