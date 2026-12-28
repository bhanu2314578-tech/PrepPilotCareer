import type { DayActivity, PlannerSession, Profile, ReminderOffset } from '@/types';

export interface ActiveHoursRange {
  start: number; // minutes from midnight
  end: number;
}

export const ACTIVE_HOUR_PRESETS: {
  key: 'early' | 'standard' | 'workday' | 'nightowl' | 'full' | 'custom';
  label: string;
  weekdayStart: number;
  weekdayEnd: number;
  weekendStart: number;
  weekendEnd: number;
}[] = [
  { key: 'early', label: 'Early Bird (4 AM – 10 PM)', weekdayStart: 4 * 60, weekdayEnd: 22 * 60, weekendStart: 4 * 60, weekendEnd: 22 * 60 },
  { key: 'standard', label: 'Standard Day (6 AM – 11 PM)', weekdayStart: 6 * 60, weekdayEnd: 23 * 60, weekendStart: 8 * 60, weekendEnd: 23 * 60 },
  { key: 'workday', label: 'Workday (8 AM – 7 PM)', weekdayStart: 8 * 60, weekdayEnd: 19 * 60, weekendStart: 9 * 60, weekendEnd: 18 * 60 },
  { key: 'nightowl', label: 'Night Owl (9 AM – 12 AM)', weekdayStart: 9 * 60, weekdayEnd: 24 * 60, weekendStart: 10 * 60, weekendEnd: 24 * 60 },
  { key: 'full', label: 'Full Day (12 AM – 12 AM)', weekdayStart: 0, weekdayEnd: 24 * 60, weekendStart: 0, weekendEnd: 24 * 60 },
];

export function activeHoursForDate(profile: Profile, date: string): ActiveHoursRange {
  const day = new Date(date + 'T00:00:00').getDay();
  const isWeekend = day === 0 || day === 6;
  const ah = profile.activeHours;
  return isWeekend
    ? { start: ah.weekendStart, end: ah.weekendEnd }
    : { start: ah.weekdayStart, end: ah.weekdayEnd };
}

/** 12-hour clock label, e.g. 13:30 -> "1:30 PM" */
export function formatTime12(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  let h = h24 % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatTime(mins: number, format: 12 | 24): string {
  return format === 12 ? formatTime12(mins) : minutesToLabel24(mins);
}

function minutesToLabel24(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTimeToMinutes(value: string): number {
  const [h, m] = value.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export const REMINDER_OFFSET_MINUTES: Record<ReminderOffset, number | null> = {
  none: null,
  at_start: 0,
  '5': 5,
  '10': 10,
  '15': 15,
  '30': 30,
};

export const REMINDER_LABELS: Record<ReminderOffset, string> = {
  none: 'No reminder',
  at_start: 'At start',
  '5': '5 min before',
  '10': '10 min before',
  '15': '15 min before',
  '30': '30 min before',
};

export interface SchedulableItem {
  id: string;
  kind: 'activity' | 'session' | 'interview' | 'mock';
  title: string;
  start: number;
  end: number;
  categoryId?: string;
  trackId?: string;
  priority?: string;
  completed?: boolean;
  reminder?: ReminderOffset;
  date: string;
}

/** True when two time ranges on the same day overlap. */
export function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export interface ConflictResult {
  withIds: string[];
  message: string | null;
}

/**
 * Returns conflict info when moving/placing an item would overlap other items.
 * `moved` is excluded from the check (it is the item being moved).
 */
export function detectConflicts(
  existing: SchedulableItem[],
  movedId: string,
  newStart: number,
  newEnd: number
): ConflictResult {
  const withIds = existing
    .filter((e) => e.id !== movedId && rangesOverlap(newStart, newEnd, e.start, e.end))
    .map((e) => e.id);
  if (withIds.length === 0) return { withIds, message: null };
  const names = existing
    .filter((e) => withIds.includes(e.id))
    .map((e) => e.title)
    .slice(0, 2)
    .join(', ');
  const extra = withIds.length > 2 ? ` and ${withIds.length - 2} more` : '';
  return {
    withIds,
    message: `Overlaps with ${names}${extra}. Choose a free slot or replace the existing item.`,
  };
}

export function reminderFireMinutes(item: SchedulableItem): number | null {
  if (!item.reminder || item.reminder === 'none') return null;
  const off = REMINDER_OFFSET_MINUTES[item.reminder];
  return off === null ? null : item.start - off;
}

/** Web Audio completion chime — short two-tone confirmation. */
export function playChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    const notes = [880, 1174.7];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const startAt = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.2, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.4);
    });
  } catch {
    // audio unavailable — silent fallback
  }
}

export function askNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) return Promise.resolve('denied');
  if (Notification.permission !== 'default') return Promise.resolve(Notification.permission);
  return Notification.requestPermission();
}

export function showBrowserNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body });
  } catch {
    // some browsers require a service worker — in-app fallback still applies
  }
}

/** Is a (possibly recurring) activity shown on the given date? */
export function activityOccursOn(a: DayActivity, date: string): boolean {
  if (a.date === date) return true;
  const rec = a.recurring ?? 'none';
  if (rec === 'none' || a.date > date) return false;
  const day = new Date(date + 'T00:00:00').getDay();
  const isWeekday = day >= 1 && day <= 5;
  if (rec === 'weekday') return isWeekday;
  if (rec === 'weekend') return !isWeekday;
  if (rec === 'daily') return true;
  if (rec === 'weekly') return (a.weekdays ?? []).includes(day);
  return false;
}

/** Occurrences of activities for a date, resolved to concrete times. */
export function activitiesForDate(activities: DayActivity[], date: string): DayActivity[] {
  return activities
    .filter((a) => activityOccursOn(a, date))
    .map((a) => (a.date === date ? a : { ...a, date }));
}

export function sessionsOnDate(sessions: PlannerSession[], date: string): PlannerSession[] {
  return sessions.filter((ps) => ps.date === date);
}
