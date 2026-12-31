import type { AppState, Topic, MasteryLevel } from '@/types';

export const MASTERY_ORDER: MasteryLevel[] = [
  'Not Started', 'Beginner', 'Learning', 'Practicing', 'Needs Revision',
  'Intermediate', 'Advanced', 'Interview Ready',
];

export const MASTERY_WEIGHT: Record<MasteryLevel, number> = {
  'Not Started': 0,
  'Beginner': 0.2,
  'Learning': 0.4,
  'Practicing': 0.55,
  'Needs Revision': 0.3,
  'Intermediate': 0.7,
  'Advanced': 0.85,
  'Interview Ready': 1,
};

export function fmtDate(date: string): string {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

export function fmtMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function dateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return dateStr(d);
}

export function daysBetween(a: string, b: string): number {
  const d1 = new Date(a + 'T00:00:00').getTime();
  const d2 = new Date(b + 'T00:00:00').getTime();
  return Math.round((d2 - d1) / 86400000);
}

export function topicReady(topic: Topic): number {
  const checked = topic.checklistDone.filter(Boolean).length;
  const checklistPart = topic.checklist.length ? checked / topic.checklist.length : 0;
  const masteryPart = MASTERY_WEIGHT[topic.mastery];
  return Math.round(((checklistPart * 0.4 + masteryPart * 0.6) * 100));
}

/** Overall readiness: mastery-weighted topic readiness blended with mock interview scores. */
export function interviewReadiness(state: AppState): number {
  const topics = state.topics;
  if (topics.length === 0) return 0;
  const topicAvg = topics.reduce((sum, t) => sum + topicReady(t), 0) / topics.length;
  const mocks = state.mockInterviews;
  const mockAvg = mocks.length
    ? mocks.reduce((sum, m) => sum + m.overallScore, 0) / mocks.length / 10 * 100
    : topicAvg;
  return Math.round(topicAvg * 0.6 + mockAvg * 0.4);
}

export function preparationScore(state: AppState): number {
  const readiness = interviewReadiness(state);
  const roadmapDone = state.roadmap.length
    ? state.roadmap.filter((d) => d.tasks.length > 0 && d.tasks.every((t) => t.done)).length / state.roadmap.length
    : 0;
  const coding = state.codingQuestions;
  const codingRate = coding.length
    ? coding.filter((q) => q.status === 'Solved').length / coding.length
    : 0;
  return Math.round(readiness * 0.5 + roadmapDone * 100 * 0.3 + codingRate * 100 * 0.2);
}

export function currentStreak(state: AppState): number {
  const dates = new Set<string>();
  for (const s of state.focusSessions) if (s.minutes >= 5) dates.add(s.date);
  for (const a of state.activities) if (a.completed && a.actualMinutes > 0) dates.add(a.date);
  for (const ps of state.plannerSessions) if (ps.completed && ps.actualMinutes > 0) dates.add(ps.date);
  let streak = 0;
  let cursor = todayStr();
  if (!dates.has(cursor)) cursor = addDays(cursor, -1);
  while (dates.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function actualMinutesOnDate(state: AppState, date: string): number {
  let total = 0;
  for (const a of state.activities) if (a.date === date) total += a.actualMinutes;
  for (const ps of state.plannerSessions) if (ps.date === date) total += ps.actualMinutes;
  for (const f of state.focusSessions) if (f.date === date) total += f.minutes;
  return total;
}

export function plannedMinutesOnDate(state: AppState, date: string): number {
  let total = 0;
  for (const a of state.activities) if (a.date === date && !a.completed) total += a.durationMinutes;
  for (const ps of state.plannerSessions) if (ps.date === date && !ps.completed) total += ps.durationMinutes;
  return total;
}

export function trackMinutes(state: AppState, days = 28): Record<string, number> {
  const cutoff = addDays(todayStr(), -days);
  const result: Record<string, number> = { aiml: 0, python: 0, fullstack: 0 };
  for (const ps of state.plannerSessions) {
    if (ps.date >= cutoff && ps.actualMinutes > 0) result[ps.trackId] += ps.actualMinutes;
  }
  const catMap: Record<string, string> = {
    aiml: 'aiml', python: 'python', fullstack: 'fullstack', interview: 'python', revision: 'aiml',
  };
  for (const a of state.activities) {
    if (a.date >= cutoff && a.actualMinutes > 0) {
      const track = catMap[a.categoryId];
      if (track) result[track] += a.actualMinutes;
    }
  }
  return result;
}

export function weeklyStudy(state: AppState, weeks = 8): { label: string; hours: number }[] {
  const result: { label: string; hours: number }[] = [];
  const now = new Date();
  const startOfWeek = (d: Date) => {
    const copy = new Date(d);
    const day = copy.getDay();
    const diff = day === 0 ? 6 : day - 1;
    copy.setDate(copy.getDate() - diff);
    return copy;
  };
  for (let i = weeks - 1; i >= 0; i--) {
    const ws = startOfWeek(now);
    ws.setDate(ws.getDate() - i * 7);
    const we = new Date(ws); we.setDate(we.getDate() + 6);
    const from = dateStr(ws), to = dateStr(we);
    let mins = 0;
    for (const a of state.activities) if (a.date >= from && a.date <= to) mins += a.actualMinutes;
    for (const ps of state.plannerSessions) if (ps.date >= from && ps.date <= to) mins += ps.actualMinutes;
    for (const f of state.focusSessions) if (f.date >= from && f.date <= to) mins += f.minutes;
    result.push({
      label: i === 0 ? 'This week' : `${weeks - 1 - i}w ago`,
      hours: Math.round((mins / 60) * 10) / 10,
    });
  }
  return result;
}

export function monthlyTrend(state: AppState, months = 6): { label: string; hours: number }[] {
  const result: { label: string; hours: number }[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const from = dateStr(new Date(d.getFullYear(), d.getMonth(), 1));
    const to = dateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    let mins = 0;
    for (const a of state.activities) if (a.date >= from && a.date <= to) mins += a.actualMinutes;
    for (const ps of state.plannerSessions) if (ps.date >= from && ps.date <= to) mins += ps.actualMinutes;
    for (const f of state.focusSessions) if (f.date >= from && f.date <= to) mins += f.minutes;
    result.push({
      label: d.toLocaleDateString('en-US', { month: 'short' }),
      hours: Math.round((mins / 60) * 10) / 10,
    });
  }
  return result;
}

export function heatmapData(state: AppState, days = 84): { date: string; hours: number }[] {
  const result: { date: string; hours: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(todayStr(), -i);
    result.push({ date, hours: Math.round((actualMinutesOnDate(state, date) / 60) * 10) / 10 });
  }
  return result;
}

export function masteryDistribution(topics: Topic[]): { mastery: MasteryLevel; count: number }[] {
  return MASTERY_ORDER.map((m) => ({
    mastery: m,
    count: topics.filter((t) => t.mastery === m).length,
  }));
}

export interface SchedulingStats {
  plannedMinutes: number;
  actualMinutes: number;
  dailyCompletion: { label: string; percent: number }[];
  weeklyCompletion: { label: string; percent: number }[];
  completedCount: number;
  missedCount: number;
  rescheduledCount: number;
}

/**
 * Scheduling effectiveness over the past `days` days. Planned and actual are
 * kept distinct: an incomplete session contributes to planned only, and focus
 * sessions count toward actual (same no-double-counting rules as the dashboard).
 */
export function schedulingStats(state: AppState, days = 28): SchedulingStats {
  const today = todayStr();
  const from = addDays(today, -days);
  const dailyCompletion: { label: string; percent: number }[] = [];
  const weeklyCompletion: { label: string; percent: number }[] = [];
  let plannedMinutes = 0;
  let actualMinutes = 0;
  let completedCount = 0;
  let missedCount = 0;
  let rescheduledCount = 0;

  const weekBuckets = new Map<string, { planned: number; actual: number }>();

  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const dayPlanned = plannedMinutesOnDate(state, date);
    const dayActual = actualMinutesOnDate(state, date);
    plannedMinutes += dayPlanned;
    actualMinutes += dayActual;

    const items = [
      ...state.activities.filter((a) => a.date === date),
      ...state.plannerSessions.filter((ps) => ps.date === date),
    ];
    for (const it of items) {
      if (it.completed) completedCount++;
      else if (date < today) missedCount++;
    }
    completedCount += state.focusSessions.filter((f) => f.date === date).length;

    const weekday = new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' });
    dailyCompletion.push({
      label: weekday,
      percent: dayPlanned > 0 ? Math.min(100, Math.round((dayActual / dayPlanned) * 100)) : dayActual > 0 ? 100 : 0,
    });

    // ISO week key from the week's Monday
    const d = new Date(date + 'T00:00:00');
    const monday = new Date(d);
    monday.setDate(monday.getDate() - ((d.getDay() + 6) % 7));
    const weekKey = dateStr(monday);
    const bucket = weekBuckets.get(weekKey) ?? { planned: 0, actual: 0 };
    bucket.planned += dayPlanned;
    bucket.actual += dayActual;
    weekBuckets.set(weekKey, bucket);
  }

  const weekKeys = Array.from(weekBuckets.keys());
  for (let i = 0; i < weekKeys.length; i++) {
    const key = weekKeys[i];
    const bucket = weekBuckets.get(key)!;
    weeklyCompletion.push({
      label: i === weekKeys.length - 1 ? 'This week' : `${weekKeys.length - 1 - i}w ago`,
      percent: bucket.planned > 0 ? Math.min(100, Math.round((bucket.actual / bucket.planned) * 100)) : bucket.actual > 0 ? 100 : 0,
    });
  }

  for (const ps of state.plannerSessions) {
    if (ps.rescheduledFrom && ps.date >= from) rescheduledCount++;
  }

  return {
    plannedMinutes,
    actualMinutes,
    dailyCompletion,
    weeklyCompletion,
    completedCount,
    missedCount,
    rescheduledCount,
  };
}
