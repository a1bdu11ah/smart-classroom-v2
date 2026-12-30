const headings = {
  course: /^(course|subject|class|module)$/i,
  teacher: /^(teacher|instructor|faculty|lecturer)$/i,
  room: /^(room|classroom|venue)$/i,
  section: /^(section|group|batch)$/i,
  day: /^(day|weekday)$/i,
  time: /^(time|timing|period)$/i,
  start: /^(start|from)$/i,
  end: /^(end|to)$/i
};
const weekday = /\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/i;
function times(value) {
  return [...value.matchAll(/\b(\d{1,2})(?:[:.](\d{2})\s*(am|pm)?|\s*(am|pm))\b/gi)].map(match => {
    const meridiem = match[3] || match[4];
    let hour = Number(match[1]);
    if (meridiem) hour = hour % 12 + (/pm/i.test(meridiem) ? 12 : 0);
    return String(hour).padStart(2, '0') + ':' + (match[2] || '00');
  });
}
export function parsePages(pages, known) {
  const rows = [];
  for (const words of pages) {
    let columns = [], previousDay = '';
    const lines = [];
    for (const word of [...words].sort((a,b) => a.y-b.y)) {
      let line = lines.at(-1);
      if (!line || Math.abs(line[0].y-word.y) > Math.max(2, word.h * .55)) lines.push(line = []);
      line.push(word);
    }
    for (const line of lines) {
      line.sort((a,b) => a.x-b.x);
      const source = line.map(w => w.text).join(' ');
      const headers = line.map(word => ({
        key: Object.keys(headings).find(k => headings[k].test(word.text.split(/\s+/)[0])), x: word.x
      })).filter(h => h.key);
      if (headers.length >= 3 && new Set(headers.map(h => h.key)).size >= 3) {
        columns = headers;
        continue;
      }
      const cells = {};
      for (const word of line) {
        const column = columns.filter(c => c.x <= word.x + word.h * .8).at(-1) || columns[0];
        if (column) cells[column.key] = [cells[column.key],word.text].filter(Boolean).join(' ');
      }
      const day = (cells.day || source).match(weekday)?.[1].toLowerCase();
      if (day) previousDay = String(['sun','mon','tue','wed','thu','fri','sat'].indexOf(day));
      const range = times(cells.time || source);
      if (!range.length && !(cells.course && (cells.room || cells.teacher))) continue;
      const row = { source, day:previousDay, start:times(cells.start || '')[0] || range[0] || '', end:times(cells.end || '')[0] || range[1] || '' };
      for (const key of ['course','teacher','room','section']) {
        row[key] = cells[key] || known[key].find(name => source.toLowerCase().includes(name.toLowerCase())) || '';
      }
      rows.push(row);
    }
  }
  return rows;
}
