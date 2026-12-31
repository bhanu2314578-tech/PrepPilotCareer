'use client';

import { useMemo } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as ChartTooltip, CartesianGrid,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import { useStore } from '@/store/useStore';
import type { TrackId } from '@/types';
import { SectionCard, CircularProgress, TRACK_META } from '@/components/shared';
import {
  interviewReadiness, preparationScore, currentStreak, weeklyStudy, monthlyTrend,
  heatmapData, trackMinutes, masteryDistribution, addDays, schedulingStats,
  todayStr, MASTERY_ORDER,
} from '@/lib/analytics';
import { cn } from '@/lib/utils';

const COLORS = [
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
  'hsl(var(--chart-4))', 'hsl(var(--chart-5))',
];

export default function InsightsPage() {
  const state = useStore();

  const readiness = interviewReadiness(state);
  const score = preparationScore(state);
  const streak = currentStreak(state);
  const week = useMemo(() => weeklyStudy(state), [state]);
  const months = useMemo(() => monthlyTrend(state), [state]);
  const heat = useMemo(() => heatmapData(state), [state]);
  const tracks = useMemo(() => trackMinutes(state), [state]);
  const sched = useMemo(() => schedulingStats(state, 28), [state]);

  const thisMonthMinutes = useMemo(() => {
    const now = new Date();
    const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    let mins = 0;
    for (const a of state.activities) if (a.date >= from) mins += a.actualMinutes;
    for (const ps of state.plannerSessions) if (ps.date >= from) mins += ps.actualMinutes;
    for (const f of state.focusSessions) if (f.date >= from) mins += f.minutes;
    return mins;
  }, [state]);

  const trackData = (Object.keys(tracks) as (keyof typeof tracks)[])
    .filter((t) => tracks[t] > 0)
    .map((t) => ({ name: TRACK_META[t as TrackId].label, value: Math.round(tracks[t] / 60 * 10) / 10 }));

  const mastery = masteryDistribution(state.topics).map((m) => ({
    mastery: m.mastery, count: m.count,
  }));

  const coding = state.codingQuestions;
  const codingSolved = coding.filter((q) => q.status === 'Solved').length;
  const codingRate = coding.length ? Math.round((codingSolved / coding.length) * 100) : 0;

  // task completion rate across planner sessions
  const taskTotal = state.plannerSessions.length;
  const taskDone = state.plannerSessions.filter((s) => s.completed).length;
  const taskRate = taskTotal ? Math.round((taskDone / taskTotal) * 100) : 0;

  const longestStreak = useMemo(() => {
    const dates = new Set<string>();
    for (const s of state.focusSessions) if (s.minutes >= 5) dates.add(s.date);
    for (const a of state.activities) if (a.completed && a.actualMinutes > 0) dates.add(a.date);
    for (const ps of state.plannerSessions) if (ps.completed && ps.actualMinutes > 0) dates.add(ps.date);
    const sortedDates = Array.from(dates).sort();
    let best = 0, run = 0, prev: string | null = null;
    for (const d of sortedDates) {
      if (prev && addDays(prev, 1) === d) run++;
      else run = 1;
      best = Math.max(best, run);
      prev = d;
    }
    return best;
  }, [state]);

  const weakTopics = state.topics.filter((t) => t.weak || t.mastery === 'Needs Revision');

  const heatMax = Math.max(...heat.map((h) => h.hours), 1);
  const weeks = useMemo(() => {
    const result: (typeof heat)[] = [];
    for (let i = 0; i < heat.length; i += 7) result.push(heat.slice(i, i + 7));
    return result;
  }, [heat]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Insights &amp; Analytics</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Every chart below is generated from your real records — study time, topic mastery, mock scores
          and task completion are kept as separate, honest measures.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <SectionCard title="Overall interview readiness">
          <div className="flex items-center gap-4">
            <CircularProgress value={readiness} size={100} strokeWidth={9} />
            <div className="text-sm">
              <p className="font-medium tabular-nums">{score}% preparation score</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Blends assessed topic mastery (60%) and mock performance (40%).
              </p>
            </div>
          </div>
        </SectionCard>
        <SectionCard title="Streaks">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-2xl font-semibold tabular-nums">{streak}d</p>
              <p className="text-xs text-muted-foreground">current</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums">{longestStreak}d</p>
              <p className="text-xs text-muted-foreground">longest</p>
            </div>
          </div>
        </SectionCard>
        <SectionCard title="Study hours this month">
          <p className="text-2xl font-semibold tabular-nums">
            {(thisMonthMinutes / 60).toFixed(1)}h
          </p>
          <p className="text-xs text-muted-foreground">
            {taskDone}/{taskTotal} planned sessions completed ({taskRate}%)
          </p>
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Planned vs actual study time (last 28 days)">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={[
              { name: 'Planned', hours: Math.round((sched.plannedMinutes / 60) * 10) / 10 },
              { name: 'Actual', hours: Math.round((sched.actualMinutes / 60) * 10) / 10 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <ChartTooltip />
              <Bar dataKey="hours" fill="hsl(var(--chart-1))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-2 text-xs text-muted-foreground">
            Planned counts every scheduled activity and session; actual counts what you really logged —
            incomplete sessions never count as done.
          </p>
        </SectionCard>

        <SectionCard title="Daily completion (% of planned)">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={sched.dailyCompletion}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis domain={[0, 100]} fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <ChartTooltip />
              <Line type="monotone" dataKey="percent" stroke="hsl(var(--chart-4))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Weekly completion (% of planned)">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={sched.weeklyCompletion}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis domain={[0, 100]} fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <ChartTooltip />
              <Bar dataKey="percent" fill="hsl(var(--chart-2))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Weekly study hours">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={week}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <ChartTooltip />
              <Bar dataKey="hours" fill="hsl(var(--chart-1))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Track-wise time allocation (last 28 days)">
          {trackData.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Log completed sessions or focus time to see allocation.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={trackData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3}>
                  {trackData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <ChartTooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </SectionCard>

        <SectionCard title="Monthly learning trend">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={months}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <ChartTooltip />
              <Line type="monotone" dataKey="hours" stroke="hsl(var(--chart-3))" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Mock interview score progression">
          {state.mockInterviews.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No mocks recorded yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={[...state.mockInterviews].sort((a, b) => a.date.localeCompare(b.date))
                .map((m) => ({ date: m.date.slice(5), score: m.overallScore }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={[0, 10]} fontSize={11} stroke="hsl(var(--muted-foreground))" />
                <ChartTooltip />
                <Line type="monotone" dataKey="score" stroke="hsl(var(--chart-5))" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          )}
        </SectionCard>

        <SectionCard title="Topic mastery distribution">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={mastery} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" allowDecimals={false} fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis type="category" dataKey="mastery" width={90} fontSize={10} stroke="hsl(var(--muted-foreground))" />
              <ChartTooltip />
              <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        <SectionCard title="Study activity heatmap (last 12 weeks)">
          <div className="overflow-x-auto pb-1">
            <div className="flex gap-1">
              {weeks.map((w, wi) => (
                <div key={wi} className="flex flex-col gap-1">
                  {w.map((d) => {
                    const level = d.hours === 0 ? 0 : d.hours < 0.5 ? 1 : d.hours < 1.5 ? 2 : d.hours < 3 ? 3 : 4;
                    return (
                      <div key={d.date} title={`${d.date}: ${d.hours}h`}
                        className={cn('h-3 w-3 rounded-sm',
                          ['bg-muted', 'bg-primary/20', 'bg-primary/40', 'bg-primary/60', 'bg-primary'][level])} />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            Less
            {['bg-muted', 'bg-primary/20', 'bg-primary/40', 'bg-primary/60', 'bg-primary'].map((c) => (
              <span key={c} className={cn('h-3 w-3 rounded-sm', c)} />
            ))}
            More
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Coding performance">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Questions tracked</span>
              <span className="font-medium tabular-nums">{coding.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Solved</span>
              <span className="font-medium tabular-nums">{codingSolved}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Success rate</span>
              <span className="font-medium tabular-nums">{codingRate}%</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Weak-topic distribution">
          {weakTopics.length === 0 ? (
            <p className="text-sm text-muted-foreground">No weak topics flagged — keep going.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {weakTopics.map((t) => (
                <span key={t.id} className="rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-xs">
                  {t.title}
                </span>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Scheduling record (last 28 days)">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Completed sessions</span>
              <span className="font-medium tabular-nums">{sched.completedCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Missed (incomplete, past)</span>
              <span className="font-medium tabular-nums">{sched.missedCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Rescheduled sessions</span>
              <span className="font-medium tabular-nums">{sched.rescheduledCount}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Missed sessions are never auto-completed — reschedule them in the planner.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Measures — kept separate">
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><span className="font-medium text-foreground">Time studied:</span> from logged sessions and focus timer.</li>
            <li><span className="font-medium text-foreground">Topics completed:</span> topics at Intermediate or above.</li>
            <li><span className="font-medium text-foreground">Assessed mastery:</span> only what you set explicitly, backed by assessment scores.</li>
            <li><span className="font-medium text-foreground">Self-reported confidence:</span> your 1–5 rating, shown separately.</li>
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
