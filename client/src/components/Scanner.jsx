import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

export default function Scanner({ active, onScan }) {
  const [code, setCode] = useState('');
  const action = active ? 'end' : 'start';
  const [permission, setPermission] = useState(() => window.Notification?.permission);
  const [ready, setReady] = useState(false);
  const [camera, setCamera] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const busy = useRef(false);
  const cameraQueue = useRef(Promise.resolve());

  async function submit(text, intent = action) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError('');
    setMessage('');
    try {
      await onScan(text.trim(), intent);
      setMessage(intent === 'start' ? 'Scan complete. Class is in session.' : 'Scan complete. Session ended.');
      setCode('');
    } catch (err) {
      setError(err.message);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  const handleDecode = useRef();
  handleDecode.current = (text, intent) => {
    setCode(text);
    setReady(false);
    setCamera(false);
    submit(text, intent);
  };

  useEffect(() => {
    if (!camera) return;
    setReady(false);
    let closed = false;
    let decoded = false;
    let scanner;
    const started = cameraQueue.current.then(async () => {
      if (closed) return;
      if (!navigator.mediaDevices?.getUserMedia) throw Error('Camera access requires HTTPS or localhost. You can also enter the room code below.');
      scanner = new Html5Qrcode('reader');
      await scanner.start({ facingMode: 'environment' }, { fps: 10 }, text => {
        if (closed || decoded) return;
        decoded = true;
        handleDecode.current(text, action);
      }, () => {});
      if (!closed) setReady(true);
    }).catch(err => {
      if (!closed) {
        const reason = String(err);
        setError(/NotAllowed|Permission/i.test(reason) ? 'Camera access was denied. Allow camera access in your browser or enter the room code below.'
          : /NotFound|DevicesNotFound/i.test(reason) ? 'No camera found. Enter the room code below.' : reason);
        setCamera(false);
      }
    });
    return () => {
      closed = true;
      cameraQueue.current = started.then(async () => {
        if (scanner?.isScanning) await scanner.stop();
        scanner?.clear();
      }).catch(() => {});
    };
  }, [camera, action]);

  return <section className="panel teacher-scanner" aria-labelledby="scan-heading">
    <header><div><small>CLASSROOM SESSION</small>
      <h2 id="scan-heading">{active ? 'End class in ' + active.room : 'Start a class'}</h2>
      <p>{active ? 'Scan the QR code in this room to end your session.' : 'Scan the room?s QR code during your scheduled class to start your session.'}</p>
    </div></header>
    <div className="scan-frame">
      {!ready && <div className="scan-placeholder"><span aria-hidden="true">?</span>
        {camera ? 'Opening camera?' : 'Camera is off'}</div>}
      <div id="reader" />
    </div>
    <button className="scan-toggle" disabled={pending} onClick={() => {
      setError(''); setMessage(''); setReady(false); setCamera(!camera);
    }}>{camera ? 'Close camera' : 'Open camera'}</button>
    <div aria-live="polite">{pending ? <p className="notice">Checking classroom?</p> : message && <p className="notice">{message}</p>}</div>
    {error && <p className="scan-error" role="alert">{error}</p>}
    <details><summary>Enter room code manually</summary>
      <form onSubmit={e => { e.preventDefault(); submit(code); }}>
        <label>Room code<input value={code} autoComplete="off" disabled={pending || camera}
          onChange={e => setCode(e.target.value)} required /></label>
        <button disabled={pending || camera || !code.trim()}>{active ? 'End session' : 'Start session'}</button>
      </form>
    </details>
    {permission && <footer>{permission === 'default' ? <button className="secondary" onClick={async () => {
      try { setPermission(await window.Notification.requestPermission()); }
      catch { setError('Browser reminders could not be enabled. Check your browser permissions.'); }
    }}>Enable class reminders</button> : <small>{permission === 'granted' ? 'Class reminders enabled' : 'Class reminders blocked in browser settings'}</small>}</footer>}
  </section>;
}
