'use client';

import { useMemo, useState } from 'react';
import { Plus, Sun, Moon, ArrowRightLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { SectionCard, EmptyState, CATEGORY_META } from '@/components/shared';
import {
  ActivityDialog, DailyReviewDialog, TimelineRow,
} from '@/components/my-day/ActivityDialog';
import type { DayActivity } from '@/types';
import { minutesToTime, fmtMinutes, actualMinutesOnDate, todayStr } from '@/lib/analytics';

export default function MyDayPage() {
  const state = useStore();
  const activities = useStore((s) => s.activities);
  const updateActivity = useStore((s) => s.updateActivity);
  const [date, setDate] = useState(todayStr());
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const isWeekend = [0, 6].includes(new Date(date + 'T00:00:00').getDay());

  const dayActivities = useMemo(() => {
    return activities
      .filter((a) => {
        if (a.date === date) return true;
        if (a.recurring === 'weekday' && !isWeekend && a.date <= date) return true;
        if (a.recurring === 'weekend' && isWeekend && a.date <= date) return true;
        return false;
      })
      .sort((a, b) => a.startMinutes - b.startMinutes);
  }, [activities, date, isWeekend]);

  const todayReview = state.dailyReviews.find((r) => r.date === date);

  const handleDrop = (targetId: string) => {
    setDragOverId(null);
    if (!dragId || dragId === targetId) return;
    const dragged = dayActivities.find((a) => a.id === dragId);
    const target = dayActivities.find((a) => a.id === targetId);
    if (!dragged || !target) return;
    if (dragged.completed || target.completed) return;
    updateActivity(dragged.id, { startMinutes: target.startMinutes });
    updateActivity(target.id, { startMinutes: dragged.startMinutes });
    setDragId(null);
  };

  const shiftDay = (delta: number) => {
    const d = new Date(date + 'T00:00:00');
    d.setDate(d.getDate() + delta);
    setDate(d.toISOString().slice(0, 10));
  };

  const plannedTotal = dayActivities
    .filter((a) => ['aiml', 'python', 'fullstack', 'interview', 'revision'].includes(a.categoryId))
    .reduce((sum, a) => sum + a.durationMinutes, 0);
  const actualTotal = dayActivities.reduce((sum, a) => sum + a.actualMinutes, 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Day</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Drag rows to swap time slots. Missed sessions are never auto-completed.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => shiftDay(-1)} aria-label="Previous day">‹</Button>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-md border bg-transparent px-2 py-1.5 text-sm"
            aria-label="Pick date"
          />
          <Button variant="outline" size="sm" onClick={() => shiftDay(1)} aria-label="Next day">›</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <SectionCard title="Planned study">
          <p className="text-2xl font-semibold tabular-nums">{fmtMinutes(plannedTotal)}</p>
        </SectionCard>
        <SectionCard title="Logged study">
          <p className="text-2xl font-semibold tabular-nums">{fmtMinutes(actualTotal)}</p>
        </SectionCard>
        <SectionCard title="Daily review">
          {todayReview
            ? <p className="text-sm text-muted-foreground">Completed for this day</p>
            : <DailyReviewDialog date={date} />}
        </SectionCard>
      </div>

      <SectionCard
        title={isWeekend ? 'Weekend schedule' : 'Weekday schedule'}
        action={
          <ActivityDialog date={date} trigger={
            <Button size="sm"><Plus className="h-4 w-4" /> Add activity</Button>
          } />
        }
      >
        {dayActivities.length === 0 ? (
          <EmptyState title="No activities yet"
            description="Add your work block, study sessions and breaks to build the routine."
            action={
              <ActivityDialog date={date} trigger={
                <Button size="sm"><Plus className="h-4 w-4" /> Create first activity</Button>
              } />
            } />
        ) : (
          <div className="space-y-2">
            {dayActivities.map((a: DayActivity) => (
              <TimelineRow
                key={`${a.id}-${a.date}`}
                activity={a}
                onDragStart={setDragId}
                onDropInto={handleDrop}
                dragOver={dragOverId === a.id}
                setDragOverId={setDragOverId}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Legend">
        <div className="flex flex-wrap gap-2">
          {Object.entries(CATEGORY_META).map(([key, meta]) => (
            <span key={key} className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
              {meta.label}
            </span>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
