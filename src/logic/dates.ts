// Calendar arithmetic with local dates. Noon avoids trouble around daylight saving changes.
import type { Weekday } from './types';

export const noon = (d: Date | string) => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
export const addDays = (d: Date | string, n: number) => { const x = noon(d); x.setDate(x.getDate() + n); return x; };
export const weekday = (d: Date | string) => ((new Date(d).getDay() + 6) % 7) as Weekday;
export const startOfWeek = (d: Date | string) => addDays(d, -weekday(d));
export const dayKey = (d: Date | string) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export const weekKey = (d: Date | string) => dayKey(startOfWeek(d));

export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
