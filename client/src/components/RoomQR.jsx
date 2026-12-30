import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';

export default function RoomQR({ room, onClose }) {
  const dialog = useRef(null);
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    let active = true;
    api('/admin/qr/' + room.id).then(result => {
      if (active) setImage(result.image);
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; element.close(); };
  }, [room.id]);
  return <dialog ref={dialog} className="room-qr" aria-labelledby="qr-title" onCancel={onClose}
    onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div><h2 id="qr-title">{room.name}</h2><p>Classroom registration QR</p>
      {image ? <img src={image} alt={'Registration QR for ' + room.name} /> : <p role="status">{error || 'Loading QR…'}</p>}
      <footer><button onClick={onClose}>Close</button>
        {image && <button className="secondary" onClick={() => window.print()}>Print QR</button>}</footer>
    </div>
  </dialog>;
}
