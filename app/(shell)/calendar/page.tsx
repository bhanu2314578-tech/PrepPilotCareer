'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Plus, ListPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { SectionCard, EmptyState, categoryMeta } from '@/components/shared';
import { SessionDialog } from '@/components/planner/SessionDialog';
import { ActivityDialog } from '@/components/my-day/ActivityDialog';
import { WeekView, buildWeekItems } from '@/components/schedule/WeekView';
import { UnsavedTaskSidebar } from '@/components/schedule/UnscheduledTaskSidebar';
import { fmtDate, fmtMinutes, minutesToTime, dateStr, addDays, todayStr } from '@/lib/analytics';
import { activitiesForDate, detectConflicts, formatTime12 } from '@/lib/time';
import type { SchedulableItem } from '@/lib/time';
import { cn } from '@/lib/utils';

type ViewMode = 'month' | 'week' | 'day';

export default function CalendarPage() {
  const router = useRouter();
  const state = useStore();
  const { plannerSessions: sessions, activities, interviews, mockInterviews: mocks } = state;
  const [view, setView] = useState<ViewMode>('week');
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState<string>(todayStr());
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [slotDraft, setSlotDraft] = useState<{ date: string; startMinutes: number } | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const monthGrid = useMemo(() => {
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(dateStr(new Date(year, month, d)));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [year, month]);

  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const itemsForDay = (day: string) => {
    const items: { label: string; time: string; color: string; kind: string }[] = [];
    for (const s of sessions.filter((x) => x.date === day)) {
      items.push({
        label: s.title, time: minutesToTime(s.startMinutes),
        color: s.completed ? 'hsl(var(--success))' : 'hsl(var(--primary))',
        kind: s.completed ? 'Completed session' : 'Study session',
      });
    }
    for (const a of activitiesForDate(activities, day)) {
      const meta = categoryMeta(a.categoryId);
      items.push({
        label: a.title, time: minutesToTime(a.startMinutes),
        color: meta.color, kind: meta.label,
      });
    }
    for (const i of interviews.filter((x) => x.date === day)) {
      items.push({ label: `${i.company} — ${i.round}`, time: i.time, color: '#f76707', kind: 'Interview' });
    }
    for (const m of mocks.filter((x) => x.date === day)) {
      items.push({ label: `Mock: ${m.category}`, time: '', color: '#e64980', kind: 'Mock interview' });
    }
    return items.sort((a, b) => a.time.localeCompare(b.time));
  };

  // week helpers
  const mondayOf = (d: Date) => {
    const copy = new Date(d);
    const diff = (copy.getDay() + 6) % 7;
    copy.setDate(copy.getDate() - diff);
    return dateStr(copy);
  };
  const [weekStart, setWeekStart] = useState<string>(() => mondayOf(new Date()));
  const weekDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const weekItems = useMemo(() => buildWeekItems(weekDates, activities, sessions), [weekDates, activities, sessions]);

  const schedulableForDate = (date: string): SchedulableItem[] => {
    const out: SchedulableItem[] = [];
    for (const a of activitiesForDate(activities, date)) {
      out.push({
        id: a.id, kind: 'activity', title: a.title, start: a.startMinutes,
        end: a.startMinutes + a.durationMinutes, categoryId: a.categoryId,
        completed: a.completed, reminder: a.reminder, date,
      });
    }
    for (const ps of sessions.filter((s) => s.date === date)) {
      out.push({
        id: ps.id, kind: 'session', title: ps.title, start: ps.startMinutes,
        end: ps.startMinutes + ps.durationMinutes, trackId: ps.trackId,
        completed: ps.completed, reminder: ps.reminder, date,
      });
    }
    return out;
  };

  const moveItem = (id: string, kind: 'activity' | 'session', date: string, startMinutes: number): 'conflict' | 'ok' => {
    const dayItems = schedulableForDate(date);
    const moved = dayItems.find((i) => i.id === id);
    if (!moved) return 'ok';
    const duration = moved.end - moved.start;
    const conflict = detectConflicts(dayItems, id, startMinutes, startMinutes + duration);
    if (conflict.message) {
      setConflictMsg(`${formatTime12(startMinutes)}: ${conflict.message}`);
      return 'conflict';
    }
    if (kind === 'activity') {
      const a = activities.find((x) => x.id === id);
      state.updateActivity(id, { startMinutes });
      // moving a one-off occurrence to another day
      if (a && a.date !== date && (a.recurring ?? 'none') === 'none') state.updateActivity(id, { date });
    } else {
      const ps = sessions.find((x) => x.id === id);
      state.updatePlannerSession(id, { startMinutes, date, rescheduledFrom: ps && ps.date !== date ? ps.date : ps?.rescheduledFrom ?? null });
    }
    setConflictMsg(null);
    return 'ok';
  };

  const resizeItem = (id: string, kind: 'activity' | 'session', durationMinutes: number): 'conflict' | 'ok' => {
    const all = kind === 'activity' ? activities : sessions;
    const item = all.find((x) => x.id === id) as (typeof activities)[number] | (typeof sessions)[number] | undefined;
    if (!item) return 'ok';
    const date = kind === 'activity' ? (item as typeof activities[number]).date : (item as typeof sessions[number]).date;
    const dayItems = schedulableForDate(date);
    const conflict = detectConflicts(dayItems, id, item.startMinutes, item.startMinutes + durationMinutes);
    if (conflict.message) {
      setConflictMsg(`Resize: ${conflict.message}`);
      return 'conflict';
    }
    if (kind === 'activity') state.updateActivity(id, { durationMinutes });
    else state.updatePlannerSession(id, { durationMinutes });
    setConflictMsg(null);
    return 'ok';
  };

  const shift = (delta: number) => {
    setConflictMsg(null);
    if (view === 'month') setCursor(new Date(year, month + delta, 1));
    else if (view === 'week') setWeekStart(addDays(weekStart, delta * 7));
    else setSelected(addDays(selected, delta));
  };

  const navLabel =
    view === 'month' ? monthLabel
    : view === 'week' ? `${fmtDate(weekStart)} – ${fmtDate(addDays(weekStart, 6))}`
    : fmtDate(selected);

  const editingSession = sessions.find((s) => s.id === editingSessionId);
  const editingActivity = activities.find((a) => a.id === editingActivityId);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Drag sessions between days and times, drag an edge to resize, click an empty slot to plan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border p-0.5">
            {(['month', 'week', 'day'] as ViewMode[]).map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={cn('rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors',
                  view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent')}>
                {v}
              </button>
            ))}
          </div>
          <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => {
            setWeekStart(mondayOf(new Date()));
            setSelected(todayStr());
            setCursor(new Date());
          }}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="min-w-44 text-center text-sm font-medium">{navLabel}</span>
        </div>
      </div>

      {conflictMsg && (
        <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm text-foreground">
          {conflictMsg}
          <button className="ml-3 underline" onClick={() => setConflictMsg(null)}>Dismiss</button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          {view === 'month' && (
            <SectionCard title={monthLabel}>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d} className="py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthGrid.map((day, i) => {
                  if (!day) return <div key={i} />;
                  const items = itemsForDay(day);
                  const isToday = day === todayStr();
                  const isSelected = day === selected;
                  return (
                    <button key={day}
                      onClick={() => { setSelected(day); setView('day'); }}
                      className={cn(
                        'min-h-20 rounded-lg border p-1.5 text-left align-top transition-colors hover:bg-muted/60',
                        isSelected && 'border-primary ring-1 ring-primary',
                        isToday && !isSelected && 'border-primary/40'
                      )}>
                      <span className={cn('text-xs font-medium tabular-nums', isToday && 'text-primary')}>
                        {new Date(day + 'T00:00:00').getDate()}
                      </span>
                      <div className="mt-1 space-y-0.5">
                        {items.slice(0, 2).map((it, j) => (
                          <div key={j} className="flex items-center gap-1 truncate text-[10px]">
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: it.color }} />
                            <span className="truncate">{it.label}</span>
                          </div>
                        ))}
                        {items.length > 2 && (
                          <span className="text-[10px] text-muted-foreground">+{items.length - 2} more</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </SectionCard>
          )}

          {view === 'week' && (
            <WeekView
              weekStart={weekStart}
              items={weekItems}
              onMoveItem={moveItem}
              onResizeItem={resizeItem}
              onItemClick={(item) => {
                if (item.kind === 'session') setEditingSessionId(item.id);
                else setEditingActivityId(item.id);
              }}
              onSlotClick={(date, startMinutes) => setSlotDraft({ date, startMinutes })}
              onDropUnscheduled={(taskId, date, startMinutes) => {
                state.scheduleUnscheduledTask(taskId, date, startMinutes);
                setSelected(date);
              }}
            />
          )}

          {view === 'day' && <DayAgenda date={selected} onEditSession={setEditingSessionId} onEditActivity={setEditingActivityId} />}

          <div className="flex gap-2">
            {slotDraft ? (
              <SessionDialog
                defaultDate={slotDraft.date}
                defaultStartMinutes={slotDraft.startMinutes}
                trigger={
                  <Button size="sm" variant="secondary">
                    <Plus className="h-3.5 w-3.5" /> Session at {formatTime12(slotDraft.startMinutes)}
                  </Button>
                }
              />
            ) : (
              <SessionDialog
                session={editingSession && editingSession.id !== 'new' ? editingSession : undefined}
                defaultDate={view === 'week' ? weekStart : selected}
                key={`session-${editingSessionId ?? 'none'}`}
                trigger={
                  <Button size="sm" onClick={() => setEditingSessionId(null)}>
                    <Plus className="h-3.5 w-3.5" /> New session
                  </Button>
                }
              />
            )}
            <ActivityDialog activity={editingActivity} date={selected} key={`activity-${editingActivityId ?? 'none'}`} trigger={
              <Button size="sm" variant="outline">
                <Plus className="h-3.5 w-3.5" /> New activity
              </Button>
            } />
          </div>
        </div>

        <div className="space-y-4">
          <UnsavedTaskSidebar onDroppedOnDate={(date) => setSelected(date)} activeDate={view === 'day' ? selected : undefined} />

          <SectionCard title="Day details">
            <p className="mb-2 text-sm font-medium">{fmtDate(selected)}</p>
            {itemsForDay(selected).length === 0 ? (
              <EmptyState title="Nothing scheduled"
                description="No sessions, routine blocks or interviews on this day." />
            ) : (
              <ul className="space-y-2">
                {itemsForDay(selected).map((it, i) => (
                  <li key={i} className="flex items-start gap-2 rounded-lg border p-2.5">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: it.color }} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{it.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {it.time && <span className="tabular-nums">{it.time} · </span>}{it.kind}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Upcoming this week">
            <ul className="space-y-2 text-sm">
              {Array.from({ length: 7 }, (_, i) => addDays(todayStr(), i)).flatMap((day) =>
                itemsForDay(day).map((it, j) => (
                  <li key={`${day}-${j}`} className="flex items-center justify-between gap-2 border-b pb-1.5 last:border-0">
                    <span className="truncate">{it.label}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {day === todayStr() ? 'Today' : fmtDate(day).split(',')[0]}
                    </span>
                  </li>
                ))
              ).slice(0, 8)}
            </ul>
          </SectionCard>
        </div>
      </div>

      {editingSession && editingSession.id !== 'new' && (
        <SessionDialog session={editingSession} trigger={<span />} />
      )}
      {editingActivity && (
        <ActivityDialog activity={editingActivity} date={editingActivity.date} trigger={<span />} />
      )}
    </div>
  );
}

function DayAgenda({
  date, onEditSession, onEditActivity,
}: {
  date: string;
  onEditSession: (id: string) => void;
  onEditActivity: (id: string) => void;
}) {
  const activities = useStore((s) => s.activities);
  const sessions = useStore((s) => s.plannerSessions);
  const dayActivities = activitiesForDate(activities, date)
    .sort((a, b) => a.startMinutes - b.startMinutes);
  const daySessions = sessions.filter((s) => s.date === date).sort((a, b) => a.startMinutes - b.startMinutes);

  return (
    <SectionCard title={`Hourly agenda — ${fmtDate(date)}`}>
      {dayActivities.length === 0 && daySessions.length === 0 ? (
        <EmptyState title="Nothing planned" description="Click a slot in the week view or use the buttons below." />
      ) : (
        <div className="space-y-1.5">
          {dayActivities.map((a) => {
            const meta = categoryMeta(a.categoryId);
            return (
              <button key={`a-${a.id}`} onClick={() => onEditActivity(a.id)}
                className="flex w-full items-center gap-3 rounded-lg border p-2.5 text-left hover:bg-muted/50">
                <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatTime12(a.startMinutes)}
                </span>
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: meta.color }} />
                <span className="min-w-0 flex-1 truncate text-sm">{a.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{fmtMinutes(a.durationMinutes)}</span>
              </button>
            );
          })}
          {daySessions.map((ps) => (
            <button key={`s-${ps.id}`} onClick={() => onEditSession(ps.id)}
              className="flex w-full items-center gap-3 rounded-lg border p-2.5 text-left hover:bg-muted/50">
              <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">
                {formatTime12(ps.startMinutes)}
              </span>
              <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
              <span className="min-w-0 flex-1 truncate text-sm">{ps.title}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{fmtMinutes(ps.durationMinutes)}</span>
            </button>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
