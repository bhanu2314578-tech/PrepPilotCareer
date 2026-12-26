'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { SectionCard, EmptyState, CATEGORY_META } from '@/components/shared';
import { SessionDialog } from '@/components/planner/SessionDialog';
import { ActivityDialog } from '@/components/my-day/ActivityDialog';
import { fmtDate, fmtMinutes, minutesToTime, dateStr, addDays, todayStr } from '@/lib/analytics';
import { cn } from '@/lib/utils';

export default function CalendarPage() {
  const sessions = useStore((s) => s.plannerSessions);
  const activities = useStore((s) => s.activities);
  const interviews = useStore((s) => s.interviews);
  const mocks = useStore((s) => s.mockInterviews);
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState<string>(todayStr());

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const grid = useMemo(() => {
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(dateStr(new Date(year, month, d)));
    }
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
    for (const a of activities.filter((x) => x.date === day && !x.completed)) {
      items.push({
        label: a.title, time: minutesToTime(a.startMinutes),
        color: CATEGORY_META[a.categoryId].color, kind: CATEGORY_META[a.categoryId].label,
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

  const shiftMonth = (delta: number) => setCursor(new Date(year, month + delta, 1));

  const selectedItems = itemsForDay(selected);
  const monthSessionCount = sessions.filter((s) => {
    const d = new Date(s.date + 'T00:00:00');
    return d.getFullYear() === year && d.getMonth() === month;
  }).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Study sessions, routine blocks, interviews and mocks in one month view.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-36 text-center text-sm font-medium">{monthLabel}</span>
          <Button variant="outline" size="icon" onClick={() => shiftMonth(1)} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <SectionCard title={monthLabel}
          action={<span className="text-xs text-muted-foreground">{monthSessionCount} sessions this month</span>}>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {grid.map((day, i) => {
              if (!day) return <div key={i} />;
              const items = itemsForDay(day);
              const isToday = day === todayStr();
              const isSelected = day === selected;
              return (
                <button key={day}
                  onClick={() => setSelected(day)}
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

        <div className="space-y-4">
          <SectionCard title="Day details">
            <p className="mb-2 text-sm font-medium">{selected}</p>
            {selectedItems.length === 0 ? (
              <EmptyState title="Nothing scheduled"
                description="No sessions, routine blocks or interviews on this day." />
            ) : (
              <ul className="space-y-2">
                {selectedItems.map((it, i) => (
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
            <div className="mt-4 flex gap-2">
              <SessionDialog defaultDate={selected} trigger={
                <Button size="sm" variant="outline" className="flex-1">
                  <Plus className="h-3.5 w-3.5" /> Session
                </Button>
              } />
              <ActivityDialog date={selected} trigger={
                <Button size="sm" variant="outline" className="flex-1">
                  <Plus className="h-3.5 w-3.5" /> Activity
                </Button>
              } />
            </div>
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
            {Array.from({ length: 7 }, (_, i) => addDays(todayStr(), i))
              .every((day) => itemsForDay(day).length === 0) && (
              <p className="text-sm text-muted-foreground">A clear week ahead — plan some sessions.</p>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
