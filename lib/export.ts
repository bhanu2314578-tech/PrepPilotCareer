import type { AppState } from '@/types';
import { activitiesForDate } from '@/lib/time';
import { topicReady, plannedMinutesOnDate, actualMinutesOnDate, addDays, todayStr, fmtDate } from '@/lib/analytics';

function csvEscape(value: string | number): string {
  const s = String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCSV(header: string[], rows: (string | number)[][]): string {
  return [header, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');
}

export function downloadCSV(filename: string, csv: string): void {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const MIN_HR = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

/** Study plan: every topic with mastery, priority and checklist progress. */
export function studyPlanCSV(state: AppState): string {
  const header = ['Track', 'Group', 'Topic', 'Mastery', 'Priority', 'Confidence (1-5)', 'Checklist %', 'Assessment score', 'Next revision'];
  const rows = state.topics.map((t) => [
    t.trackId, t.groupName, t.title, t.mastery, t.priority, t.confidence,
    topicReady(t), t.assessmentScore ?? '', t.nextRevisionDate ?? '',
  ]);
  return toCSV(header, rows);
}

/** Calendar schedule: every scheduled block (sessions, activities, interviews, mocks) in a date range. */
export function scheduleCSV(state: AppState, days: number): string {
  const header = ['Date', 'Weekday', 'Start', 'End', 'Title', 'Type', 'Status'];
  const rows: (string | number)[][] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(todayStr(), i);
    const weekday = new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' });
    for (const ps of state.plannerSessions.filter((s) => s.date === date)) {
      rows.push([date, weekday, MIN_HR(ps.startMinutes), MIN_HR(ps.startMinutes + ps.durationMinutes),
        ps.title, `${ps.trackId} session`, ps.completed ? 'Completed' : date < todayStr() ? 'Missed' : 'Planned']);
    }
    for (const a of activitiesForDate(state.activities, date)) {
      rows.push([date, weekday, MIN_HR(a.startMinutes), MIN_HR(a.startMinutes + a.durationMinutes),
        a.title, a.categoryId, a.completed ? 'Completed' : date < todayStr() ? 'Missed' : 'Planned']);
    }
    for (const it of state.interviews.filter((x) => x.date === date)) {
      rows.push([date, weekday, it.time, '', `${it.company} — ${it.round}`, 'Interview', it.prepStatus]);
    }
    for (const m of state.mockInterviews.filter((x) => x.date === date)) {
      rows.push([date, weekday, '', '', `Mock interview: ${m.category}`, 'Mock', `Score ${m.overallScore}/10`]);
    }
  }
  rows.sort((a, b) => (a[0] === b[0] ? String(a[2]).localeCompare(String(b[2])) : String(a[0]).localeCompare(String(b[0]))));
  return toCSV(header, rows);
}

/** Completion insights: per-day planned vs actual for the past `days` days. */
export function insightsCSV(state: AppState, days: number): string {
  const header = ['Date', 'Planned (min)', 'Actual (min)', 'Completion %'];
  const today = todayStr();
  const rows: (string | number)[][] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const planned = plannedMinutesOnDate(state, date);
    const actual = actualMinutesOnDate(state, date);
    const pct = planned > 0 ? Math.min(100, Math.round((actual / planned) * 100)) : actual > 0 ? 100 : 0;
    rows.push([date, planned, actual, pct]);
  }
  return toCSV(header, rows);
}

export interface ReportStats {
  topicsTotal: number;
  topicsReady: number;
  codingSolved: number;
  codingTotal: number;
  mocks: number;
  mockAvg: number;
  plannedMinutes: number;
  actualMinutes: number;
  completedCount: number;
  missedCount: number;
  rescheduledCount: number;
}

export function computeReportStats(state: AppState, days = 28): ReportStats {
  const today = todayStr();
  const from = addDays(today, -days);
  let plannedMinutes = 0;
  let actualMinutes = 0;
  let completedCount = 0;
  let missedCount = 0;
  let rescheduledCount = 0;
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    plannedMinutes += plannedMinutesOnDate(state, date);
    actualMinutes += actualMinutesOnDate(state, date);
    for (const a of state.activities.filter((x) => x.date === date)) {
      if (a.completed) completedCount++; else if (date < today) missedCount++;
    }
    for (const ps of state.plannerSessions.filter((x) => x.date === date)) {
      if (ps.completed) completedCount++; else if (date < today) missedCount++;
      if (ps.rescheduledFrom && ps.date >= from) rescheduledCount++;
    }
  }
  const mockScores = state.mockInterviews.map((m) => m.overallScore);
  return {
    topicsTotal: state.topics.length,
    topicsReady: state.topics.filter((t) => t.mastery === 'Intermediate' || t.mastery === 'Advanced' || t.mastery === 'Interview Ready').length,
    codingSolved: state.codingQuestions.filter((q) => q.status === 'Solved').length,
    codingTotal: state.codingQuestions.length,
    mocks: state.mockInterviews.length,
    mockAvg: mockScores.length ? Math.round((mockScores.reduce((s, v) => s + v, 0) / mockScores.length) * 10) / 10 : 0,
    plannedMinutes,
    actualMinutes,
    completedCount,
    missedCount,
    rescheduledCount,
  };
}

/**
 * Printable progress report. Opens a styled window and triggers the browser's
 * print dialog — "Save as PDF" produces the file without extra dependencies.
 */
export function printProgressReportPDF(state: AppState, days = 28): boolean {
  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) return false;
  const s = computeReportStats(state, days);
  const hours = (m: number) => `${Math.round((m / 60) * 10) / 10}h`;
  const dayRows: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(todayStr(), -i);
    const planned = plannedMinutesOnDate(state, date);
    const actual = actualMinutesOnDate(state, date);
    const pct = planned > 0 ? Math.min(100, Math.round((actual / planned) * 100)) : actual > 0 ? 100 : 0;
    dayRows.push(`<tr><td>${fmtDate(date)}</td><td>${hours(planned)}</td><td>${hours(actual)}</td><td>${pct}%</td></tr>`);
  }
  const topicRows = state.topics
    .filter((t) => t.mastery !== 'Not Started')
    .slice(0, 40)
    .map((t) => `<tr><td>${t.title}</td><td>${t.groupName}</td><td>${t.mastery}</td><td>${topicReady(t)}%</td></tr>`)
    .join('');

  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>PrepPilot progress report</title>
  <style>
    body{font-family:system-ui,sans-serif;margin:40px;color:#111}
    h1{font-size:22px;margin:0 0 4px} h2{font-size:15px;margin:28px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}
    .sub{color:#555;font-size:13px;margin:0 0 20px}
    table{width:100%;border-collapse:collapse;font-size:12px}
    td,th{border:1px solid #ddd;padding:5px 8px;text-align:left}
    th{background:#f5f5f5}
    .cards{display:flex;gap:12px;flex-wrap:wrap}
    .card{border:1px solid #ddd;border-radius:8px;padding:10px 14px;min-width:130px}
    .card b{display:block;font-size:18px}
    .card span{font-size:11px;color:#555}
    .note{font-size:11px;color:#666;margin-top:6px}
  </style></head><body>
  <h1>PrepPilot — preparation progress report</h1>
  <p class="sub">${state.profile.displayName} · ${state.profile.targetRole} · generated ${fmtDate(todayStr())} · covers the past ${days} days</p>
  <div class="cards">
    <div class="card"><b>${s.topicsReady}/${s.topicsTotal}</b><span>topics at Intermediate or above</span></div>
    <div class="card"><b>${s.codingSolved}/${s.codingTotal}</b><span>coding questions solved</span></div>
    <div class="card"><b>${s.mocks} (${s.mockAvg}/10)</b><span>mock interviews, average score</span></div>
    <div class="card"><b>${hours(s.actualMinutes)}</b><span>actual study time (${days} days)</span></div>
    <div class="card"><b>${hours(s.plannedMinutes)}</b><span>planned study time (${days} days)</span></div>
  </div>
  <h2>Scheduling record (${days} days)</h2>
  <table><tr><th>Completed sessions</th><th>Missed sessions</th><th>Rescheduled</th></tr>
  <tr><td>${s.completedCount}</td><td>${s.missedCount}</td><td>${s.rescheduledCount}</td></tr></table>
  <p class="note">Missed sessions are never auto-completed. Planned and actual time are reported separately.</p>
  <h2>Daily planned vs actual</h2>
  <table><tr><th>Date</th><th>Planned</th><th>Actual</th><th>Completion</th></tr>${dayRows.join('')}</table>
  <h2>Topics in progress</h2>
  <table><tr><th>Topic</th><th>Group</th><th>Mastery</th><th>Readiness</th></tr>${topicRows}</table>
  <p class="note">Readiness blends checklist progress (40%) and self-assessed mastery (60%). Figures come only from recorded data.</p>
  </body></html>`);
  win.document.close();
  win.focus();
  win.print();
  return true;
}
