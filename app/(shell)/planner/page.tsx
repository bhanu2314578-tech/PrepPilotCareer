'use client';

import { useMemo, useState } from 'react';
import { Plus, Wand2, Trash2, Pencil, CheckCircle2, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useStore } from '@/store/useStore';
import { SessionDialog } from '@/components/planner/SessionDialog';
import { SectionCard, TrackBadge } from '@/components/shared';
import { fmtMinutes, minutesToTime, dateStr, addDays, todayStr, fmtDate } from '@/lib/analytics';
import { suggestSchedule, validateSession, timeToMinutes } from '@/lib/scheduling';
import { cn } from '@/lib/utils';


export default function PlannerPage() {
  const state = useStore();
  const sessions = useStore((s) => s.plannerSessions);
  const updateSession = useStore((s) => s.updatePlannerSession);
  const deleteSession = useStore((s) => s.deletePlannerSession);
  const toggleCompleted = useStore((s) => s.togglePlannerSessionCompleted);
  const addSession = useStore((s) => s.addPlannerSession);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
    return dateStr(d);
  });
  const [suggestions, setSuggestions] = useState<ReturnType<typeof suggestSchedule>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const weekSessions = useMemo(
    () => sessions.filter((s) => weekDays.includes(s.date)),
    [sessions, weekDays]
  );

  const weeklyTarget = state.profile.weeklyStudyTargetHours * 60;
  const weekActual = weekSessions.reduce((sum, s) => sum + s.actualMinutes, 0);
  const weekPlanned = weekSessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  const runScheduler = () => {
    setSuggestions(suggestSchedule(state, 7));
    setShowSuggestions(true);
  };

  const acceptSuggestion = (s: (typeof suggestions)[number]) => {
    addSession({
      date: s.date, title: s.title, trackId: s.trackId, topicId: s.topicId,
      startMinutes: s.startMinutes, durationMinutes: s.durationMinutes, priority: s.priority,
    });
    setSuggestions((prev) => prev.filter((x) => x !== s));
  };

  const missed = sessions.filter((s) => !s.completed && s.date < todayStr());

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Weekly Planner</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Plan study sessions across the week. Completed sessions stay locked.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setWeekStart(addDays(weekStart, -7))}>‹ Prev</Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(addDays(weekStart, 7))}>Next ›</Button>
          <SessionDialog defaultDate={todayStr()} trigger={
            <Button size="sm"><Plus className="h-4 w-4" /> New session</Button>
          } />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <SectionCard title="Weekly target">
          <div className="flex items-center gap-3">
            <Target className="h-5 w-5 text-primary" />
            <div className="flex-1">
              <p className="text-sm font-medium tabular-nums">
                {fmtMinutes(weekActual)} of {fmtMinutes(weeklyTarget)} logged
              </p>
              <Progress value={weeklyTarget ? Math.min(100, (weekActual / weeklyTarget) * 100) : 0}
                className="mt-2 h-2" />
            </div>
          </div>
        </SectionCard>
        <SectionCard title="Planned this week">
          <p className="text-2xl font-semibold tabular-nums">{fmtMinutes(weekPlanned)}</p>
          <p className="text-xs text-muted-foreground">
            {weekSessions.filter((s) => s.completed).length} of {weekSessions.length} completed
          </p>
        </SectionCard>
        <SectionCard title="Scheduling assistant">
          <Button size="sm" variant="outline" onClick={runScheduler} className="w-full">
            <Wand2 className="h-4 w-4" /> Suggest schedule
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Fills free evening slots using your pending tasks, priorities and track targets. Never overbooks.
          </p>
        </SectionCard>
      </div>

      {showSuggestions && (
        <SectionCard title={`Suggested sessions (${suggestions.length})`}
          action={<Button variant="ghost" size="sm" onClick={() => setShowSuggestions(false)}>Dismiss</Button>}>
          {suggestions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No suggestions — either everything is scheduled or your study window is full.
            </p>
          ) : (
            <ul className="space-y-2">
              {suggestions.map((s, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                  <div>
                    <p className="text-sm font-medium">{s.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {fmtDate(s.date)} at {minutesToTime(s.startMinutes)} · {fmtMinutes(s.durationMinutes)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrackBadge trackId={s.trackId} />
                    <Button size="sm" onClick={() => acceptSuggestion(s)}>Add</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      )}

      {missed.length > 0 && (
        <SectionCard title={`Missed sessions (${missed.length})`}>
          <p className="mb-3 text-xs text-muted-foreground">
            These past sessions remain incomplete. Reschedule them into an open slot.
          </p>
          <ul className="space-y-2">
            {missed.slice(0, 5).map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{s.title}</p>
                  <p className="text-xs text-muted-foreground">Was scheduled for {fmtDate(s.date)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <SessionDialog session={s} trigger={
                    <Button size="sm" variant="outline"><Pencil className="h-3.5 w-3.5" /> Reschedule</Button>
                  } />
                  <Button size="sm" variant="ghost" onClick={() => deleteSession(s.id)}
                    aria-label={`Delete ${s.title}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      <div className="grid gap-3 md:grid-cols-7">
        {weekDays.map((day) => {
          const daySessions = weekSessions
            .filter((s) => s.date === day)
            .sort((a, b) => a.startMinutes - b.startMinutes);
          const isToday = day === todayStr();
          const dayPlanned = daySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
          return (
            <div key={day}
              className={cn('rounded-xl border bg-card p-3', isToday && 'ring-2 ring-primary/40')}>
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {new Date(day + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}
                  </p>
                  <p className={cn('text-sm font-semibold', isToday && 'text-primary')}>
                    {new Date(day + 'T00:00:00').getDate()}
                  </p>
                </div>
                <SessionDialog defaultDate={day} trigger={
                  <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Add session on ${day}`}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                } />
              </div>
              {dayPlanned > 0 && (
                <p className="mb-2 text-[11px] text-muted-foreground tabular-nums">{fmtMinutes(dayPlanned)} planned</p>
              )}
              <div className="space-y-1.5">
                {daySessions.map((s) => (
                  <div key={s.id}
                    className={cn('rounded-lg border p-2 text-xs transition-colors',
                      s.completed && 'bg-muted/50')}>
                    <div className="flex items-start justify-between gap-1">
                      <p className={cn('font-medium leading-snug', s.completed && 'line-through text-muted-foreground')}>
                        {s.title}
                      </p>
                      <Checkbox checked={s.completed}
                        onCheckedChange={() => toggleCompleted(s.id)}
                        aria-label={`Mark ${s.title} ${s.completed ? 'incomplete' : 'complete'}`}
                        className="h-3.5 w-3.5" />
                    </div>
                    <p className="mt-1 text-muted-foreground tabular-nums">
                      {minutesToTime(s.startMinutes)} · {fmtMinutes(s.durationMinutes)}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <TrackBadge trackId={s.trackId} />
                      <div className="flex gap-0.5">
                        {s.completed ? (
                          <CheckCircle2 className="h-3 w-3 text-success" />
                        ) : (
                          <>
                            <SessionDialog session={s} trigger={
                              <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="Edit session">
                                <Pencil className="h-3 w-3" />
                              </Button>
                            } />
                            <Button variant="ghost" size="icon" className="h-6 w-6"
                              onClick={() => deleteSession(s.id)} aria-label="Delete session">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
