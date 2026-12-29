// Calendar file with one weekly appointment per training day, so the phone can do the reminding.
import { addDays, weekday, WEEKDAYS } from './dates';
import type { Weekday } from './types';

const DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const pad = (n: number) => String(n).padStart(2, '0');
// Local time without a time zone: the appointment stays at 18:00 wherever the phone is
const stamp = (d: Date, h: number, m: number) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`;

export function buildIcs(days: Weekday[], time: string, now: Date, title: string, minutes = 20): string {
  const [h, m] = time.split(':').map(Number);
  const events = days.flatMap((day) => {
    const first = addDays(now, (day - weekday(now) + 7) % 7);
    return [
      'BEGIN:VEVENT',
      `UID:training-${DAYS[day]}@kettlebell-trainer`,
      `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
      `DTSTART:${stamp(first, h, m)}`,
      `DURATION:PT${minutes + 5}M`,
      `RRULE:FREQ=WEEKLY;BYDAY=${DAYS[day]}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:Training am ${WEEKDAYS[day]}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:-PT15M', 'END:VALARM',
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//kettlebell-trainer//DE', ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
