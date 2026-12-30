import React, { useEffect, useState } from "react";
import { api } from "../api";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", second: "2-digit"
});

export default function Attendance() {
  const [date, setDate] = useState("");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    let timer;
    setReport(null);
    async function refresh() {
      try {
        const result = await api("/admin/attendance" + (date ? "?date=" + date : ""));
        if (!cancelled) {
          setReport(result);
          setError("");
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
      if (!cancelled) timer = setTimeout(refresh, 5000);
    }
    refresh();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [date]);
  return <>
    <div className="toolbar">
      <input aria-label="Attendance date" type="date" value={date || report?.date || ""}
        onChange={e => setDate(e.target.value)} />
      <button onClick={() => setDate("")}>Today</button>
    </div>
    <p className="muted">Karachi time · Scans are matched against the current weekly timetable.</p>
    {error && <p role="alert">{error}</p>}
    {report && <div className="panel tablewrap"><table>
      <thead><tr>{["Teacher","Class","Scheduled","Status","Started","Ended"].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{report.rows.map((r,i) => <tr key={i}>
        <td><strong>{r.teacher}</strong></td>
        <td>{r.course || "Recorded session"}<br/><small>{[r.section,r.room].filter(Boolean).join(" · ")}</small></td>
        <td>{r.start ? r.start+" – "+r.end : "—"}</td>
        <td><span className={"attendance-tag " + (r.started ? "Available" : r.status === "No scan" ? "Occupied" : "")}>{r.status}</span></td>
        <td>{r.started ? clock.format(new Date(r.started)) : "—"}</td>
        <td>{r.ended ? clock.format(new Date(r.ended)) : "—"}{r.closed_by_admin === 1 && <small> (admin)</small>}</td>
      </tr>)}</tbody>
    </table>{!report.rows.length && <p>No classes or scans for this date.</p>}</div>}
  </>;
}
