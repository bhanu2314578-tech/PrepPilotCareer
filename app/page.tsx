'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  Flame, Target, CalendarClock, CheckCircle2, Circle, Clock, Sparkles,
  ChevronRight, BookOpen, Mic, Briefcase,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  StatCard, SectionCard, CircularProgress, TrackBadge, PriorityBadge, EmptyState,
} from '@/components/shared';
import {
  actualMinutesOnDate, plannedMinutesOnDate, currentStreak, fmtMinutes,
  interviewReadiness, preparationScore, fmtDate, addDays, todayStr, daysBetween,
} from '@/lib/analytics';
import { cn } from '@/lib/utils';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Working late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function OverviewPage() {
  const state = useStore();
  const today = todayStr();

  const upcomingInterview = useMemo(() => {
    return [...state.interviews]
      .filter((i) => daysBetween(today, i.date) >= 0)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
  }, [state.interviews, today]);

  const todaySessions = state.plannerSessions
    .filter((s) => s.date === today)
    .sort((a, b) => a.startMinutes - b.startMinutes);
  const todayActivities = state.activities
    .filter((a) => a.date === today || a.recurring === 'weekday')
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const priorities = [...todaySessions]
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return order[a.priority] - order[b.priority];
    })
    .slice(0, 3);

  const actualMins = actualMinutesOnDate(state, today);
  const plannedMins = plannedMinutesOnDate(state, today);
  const completed = todaySessions.filter((s) => s.completed).length;
  const pending = todaySessions.filter((s) => !s.completed).length;
  const streak = currentStreak(state);
  const readiness = interviewReadiness(state);
  const score = preparationScore(state);
  const target = state.profile.dailyStudyTargetHours * 60;
  const dayGoal = target > 0 ? Math.min(100, (actualMins / target) * 100) : 0;

  const roadmapDoneDays = state.roadmap.filter(
    (d) => d.tasks.length > 0 && d.tasks.every((t) => t.done)
  ).length;
  const currentLearningDay = Math.min(
    state.roadmap.length,
    state.roadmap.findIndex((d) => !d.tasks.every((t) => t.done)) + 1 || state.roadmap.length
  );
  const topicsCompleted = state.topics.filter(
    (t) => t.mastery === 'Intermediate' || t.mastery === 'Advanced' || t.mastery === 'Interview Ready'
  ).length;

  const subjectProgress = (['aiml', 'python', 'fullstack'] as const).map((trackId) => {
    const topics = state.topics.filter((t) => t.trackId === trackId);
    const done = topics.filter(
      (t) => t.mastery === 'Intermediate' || t.mastery === 'Advanced' || t.mastery === 'Interview Ready'
    ).length;
    return {
      trackId,
      percent: topics.length ? Math.round((done / topics.length) * 100) : 0,
      done, total: topics.length,
    };
  });

  const upcoming = useMemo(() => {
    const items: { label: string; sub: string; icon: React.ReactNode }[] = [];
    for (const ps of state.plannerSessions.filter((s) => !s.completed && s.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)) {
      items.push({
        label: ps.title,
        sub: `${fmtDate(ps.date)} — ${fmtMinutes(ps.durationMinutes)}`,
        icon: <BookOpen className="h-4 w-4" />,
      });
    }
    for (const r of state.revisionItems.filter((r) => !r.done).slice(0, 2)) {
      items.push({
        label: `Revise: ${r.topicTitle}`,
        sub: `Due ${fmtDate(r.nextRevisionDate)}`,
        icon: <Sparkles className="h-4 w-4" />,
      });
    }
    for (const mi of [...state.mockInterviews].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 1)) {
      items.push({ label: `Last mock: ${mi.category}`, sub: `Scored ${mi.overallScore}/10 on ${fmtDate(mi.date)}`, icon: <Mic className="h-4 w-4" /> });
    }
    if (upcomingInterview) {
      items.push({
        label: `${upcomingInterview.company} — ${upcomingInterview.round}`,
        sub: `${fmtDate(upcomingInterview.date)} at ${upcomingInterview.time}`,
        icon: <Briefcase className="h-4 w-4" />,
      });
    }
    return items.slice(0, 6);
  }, [state, today, upcomingInterview]);

  const weekStudy = useMemo(() => {
    const totals: number[] = Array(7).fill(0);
    const start = new Date();
    const day = start.getDay();
    start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      totals[i] = Math.round(actualMinutesOnDate(state, key) / 60 * 10) / 10;
    }
    return totals;
  }, [state]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="animate-fade-in-up">
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting()}, {state.profile.displayName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          {' · '}Day {currentLearningDay} of {state.roadmap.length} · Target role: {state.profile.targetRole}
          {upcomingInterview && (
            <> · Next interview: {upcomingInterview.company} in {daysBetween(today, upcomingInterview.date)} days</>
          )}
        </p>
        <p className="mt-1 text-sm italic text-primary">
          Prepare with purpose. Progress every day.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Study streak" value={`${streak}d`} icon={<Flame className="h-4 w-4 text-warning" />}
          hint={streak > 0 ? 'Keep it going' : 'Start today'} />
        <StatCard label="Interview readiness" value={`${readiness}%`} icon={<Target className="h-4 w-4 text-primary" />}
          hint={`Prep score ${score}%`} />
        <StatCard label="Study today" value={fmtMinutes(actualMins)} icon={<Clock className="h-4 w-4" />}
          hint={`Target ${fmtMinutes(target)}`} />
        <StatCard label="Topics interview-ready" value={topicsCompleted} icon={<CheckCircle2 className="h-4 w-4 text-success" />}
          hint={`of ${state.topics.length} total`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Today's priorities" className="lg:col-span-2"
          action={<Button asChild variant="ghost" size="sm"><Link href="/planner">Planner <ChevronRight className="h-3.5 w-3.5" /></Link></Button>}>
          {priorities.length === 0 ? (
            <EmptyState title="Nothing scheduled for today"
              description="Plan learning sessions in the Weekly Planner and your top priorities will appear here."
              action={<Button asChild size="sm"><Link href="/planner">Open planner</Link></Button>} />
          ) : (
            <ul className="space-y-2">
              {priorities.map((ps) => (
                <li key={ps.id}
                  className={cn('flex flex-wrap items-center gap-2 rounded-lg border p-3 transition-colors',
                    ps.completed && 'opacity-60')}>
                  <Checkbox
                    checked={ps.completed}
                    onCheckedChange={() => useStore.getState().togglePlannerSessionCompleted(ps.id)}
                    aria-label={`Mark ${ps.title} ${ps.completed ? 'incomplete' : 'complete'}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={cn('truncate text-sm font-medium', ps.completed && 'line-through')}>{ps.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <TrackBadge trackId={ps.trackId} />
                      <span>{fmtMinutes(ps.durationMinutes)}</span>
                      <span className="tabular-nums">
                        {String(Math.floor(ps.startMinutes / 60)).padStart(2, '0')}:
                        {String(ps.startMinutes % 60).padStart(2, '0')}
                      </span>
                    </div>
                  </div>
                  <PriorityBadge priority={ps.priority} />
                  {ps.completed
                    ? <CheckCircle2 className="h-4 w-4 text-success" />
                    : <Circle className="h-4 w-4 text-muted-foreground/40" />}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Daily progress">
          <div className="flex flex-col items-center gap-4">
            <CircularProgress value={dayGoal} sublabel="of daily goal" />
            <div className="w-full space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Planned</span>
                <span className="font-medium tabular-nums">{fmtMinutes(plannedMins)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Actual</span>
                <span className="font-medium tabular-nums">{fmtMinutes(actualMins)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sessions done</span>
                <span className="font-medium tabular-nums">{completed} of {todaySessions.length}</span>
              </div>
            </div>
            <div className="w-full space-y-2">
              {subjectProgress.map((sp) => (
                <div key={sp.trackId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <TrackBadge trackId={sp.trackId} />
                    <span className="text-muted-foreground tabular-nums">{sp.done}/{sp.total}</span>
                  </div>
                  <Progress value={sp.percent} className="h-1.5" />
                </div>
              ))}
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Upcoming activities">
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing scheduled yet. Plan your week in the Weekly Planner.</p>
          ) : (
            <ul className="space-y-3">
              {upcoming.map((u, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 text-muted-foreground">{u.icon}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{u.label}</p>
                    <p className="text-xs text-muted-foreground">{u.sub}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="This week's study hours"
          action={<Badge variant="secondary" className="text-[11px]">
            {state.profile.weeklyStudyTargetHours}h weekly target
          </Badge>}>
          <div className="flex h-36 items-end gap-2">
            {weekStudy.map((hours, i) => {
              const max = Math.max(...weekStudy, state.profile.dailyStudyTargetHours, 1);
              return (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div className="w-full rounded-md bg-primary/80 transition-all"
                      style={{ height: `${Math.max(4, (hours / max) * 100)}%` }}
                      title={`${hours}h`} />
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" />
            Roadmap progress: {roadmapDoneDays}/{state.roadmap.length} days completed
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
