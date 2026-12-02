function toIcsDateTime(dateStr, timeStr) {
  const [year, month, day] = String(dateStr).split('-');
  const [hours, minutes] = String(timeStr).split(':');
  return `${year}${month}${day}T${hours.padStart(2, '0')}${minutes.padStart(2, '0')}00`;
}

export function downloadCalendarInvite({
  title,
  date,
  startTime,
  endTime,
  notes = '',
  location = 'SlotDesk Studio',
}) {
  if (!date || !startTime || !endTime) return;

  const dtStart = toIcsDateTime(date, startTime);
  const dtEnd = toIcsDateTime(date, endTime);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const uid = `slotdesk-${Date.now()}@slotdesk.app`;

  const description = notes
    ? `Booked via SlotDesk. Notes: ${String(notes).replace(/\r?\n/g, ' ')}`
    : 'Booked via SlotDesk.';

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SlotDesk//Appointment Booking//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${title} — SlotDesk`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([icsLines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${String(title || 'appointment')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')}-${date}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}