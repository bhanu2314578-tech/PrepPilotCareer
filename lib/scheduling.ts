import type { AppState, DayActivity, PlannerSession, Priority, TrackId } from '@/types';
import { addDays, todayStr } from '@/lib/analytics';

export interface ScheduleSuggestion {
  date: string;
  startMinutes: number;
  durationMinutes: number;
  trackId: TrackId;
  title: string;
  priority: Priority;
  topicId: string | null;
}

const PRIORITY_WEIGHT: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function busyBlocks(state: AppState, date: string): { start: number; end: number }[] {
  const blocks: { start: number; end: number }[] = [];
  for (const a of state.activities) {
    if (a.date === date || (a.recurring === 'weekday' && isWeekday(date)) || (a.recurring === 'daily')) {
      if (a.categoryId === 'work' || a.categoryId === 'break' || a.categoryId === 'personal') {
        blocks.push({ start: a.startMinutes, end: a.startMinutes + a.durationMinutes });
      }
    }
  }
  for (const ps of state.plannerSessions) {
    if (ps.date === date) {
      blocks.push({ start: ps.startMinutes, end: ps.startMinutes + ps.durationMinutes });
    }
  }
  return blocks.sort((x, y) => x.start - y.start);
}

function isWeekday(date: string): boolean {
  const day = new Date(date + 'T00:00:00').getDay();
  return day >= 1 && day <= 5;
}

function freeSlots(
  blocks: { start: number; end: number }[],
  windowStart: number,
  windowEnd: number,
  minDuration: number
): { start: number; end: number }[] {
  const slots: { start: number; end: number }[] = [];
  let cursor = windowStart;
  for (const b of blocks) {
    if (b.end <= windowStart || b.start >= windowEnd) continue;
    if (b.start - cursor >= minDuration) slots.push({ start: cursor, end: b.start });
    cursor = Math.max(cursor, b.end);
  }
  if (windowEnd - cursor >= minDuration) slots.push({ start: cursor, end: windowEnd });
  return slots;
}

/**
 * Lightweight scheduler: reads available evening study hours, pending tasks,
 * priorities and track allocation targets, then fills free slots without overbooking.
 */
export function suggestSchedule(state: AppState, days = 7): ScheduleSuggestion[] {
  const pending = state.plannerSessions.filter((s) => !s.completed);
  if (pending.length === 0) return [];
  const sorted = [...pending].sort((a, b) => {
    const pw = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
    if (pw !== 0) return pw;
    return a.date.localeCompare(b.date);
  });

  const suggestions: ScheduleSuggestion[] = [];
  const studyStart = timeToMinutes(state.profile.studyStartTime);
  const studyEnd = Math.max(timeToMinutes(state.profile.studyEndTime), studyStart + 30);
  const sessionLen = 45;

  for (let d = 0; d < days; d++) {
    const date = addDays(todayStr(), d);
    const blocks = busyBlocks(state, date);
    const slots = freeSlots(blocks, studyStart, studyEnd, sessionLen);
    for (const slot of slots) {
      let cursor = slot.start;
      while (cursor + sessionLen <= slot.end && sorted.length > 0) {
        const task = sorted.shift();
        if (!task) break;
        suggestions.push({
          date,
          startMinutes: cursor,
          durationMinutes: Math.min(sessionLen, task.durationMinutes),
          trackId: task.trackId,
          title: task.title,
          priority: task.priority,
          topicId: task.topicId ?? null,
        });
        cursor += sessionLen;
      }
      if (sorted.length === 0) break;
    }
    if (sorted.length === 0) break;
  }
  return suggestions;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function validateSession(
  startMinutes: number, durationMinutes: number
): string | null {
  if (startMinutes < 0 || startMinutes > 24 * 60) return 'Start time must be within the day.';
  if (durationMinutes < 5) return 'Duration must be at least 5 minutes.';
  if (durationMinutes > 12 * 60) return 'Duration cannot exceed 12 hours.';
  if (startMinutes + durationMinutes > 24 * 60) return 'Session ends after midnight — adjust start or duration.';
  return null;
}
