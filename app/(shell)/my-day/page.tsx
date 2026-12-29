'use client';

import { useMemo, useState } from 'react';
import { Plus, Play, ListPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { SectionCard, EmptyState, CATEGORY_META } from '@/components/shared';
import {
  ActivityDialog, DailyReviewDialog, TimelineRow, recurrenceLabel,
} from '@/components/my-day/ActivityDialog';
import { UnsavedTaskSidebar } from '@/components/schedule/UnscheduledTaskSidebar';
import type { DayActivity } from '@/types';
import { fmtMinutes, todayStr } from '@/lib/analytics';
import { activitiesForDate, formatTime12 } from '@/lib/time';

export default function MyDayPage() {
  const state = useStore();
  const activities = useStore((s) => s.activities);
  const updateActivity = useStore((s) => s.updateActivity);
  const addFocusSession = useStore((s) => s.addFocusSession);
  const [date, setDate] = useState(todayStr());
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const dayActivities = useMemo(() => {
    return activitiesForDate(activities, date)
      .sort((a, b) => a.startMinutes - b.startMinutes);
  }, [activities, date]);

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

  const studyCategories = ['aiml', 'python', 'fullstack', 'interview', 'revision', 'deep_learning', 'genai', 'mock_interview', 'aptitude'];
  const plannedTotal = dayActivities
    .filter((a) => studyCategories.includes(a.categoryId))
    .reduce((sum, a) => sum + a.durationMinutes, 0);
  const actualTotal = dayActivities.reduce((sum, a) => sum + a.actualMinutes, 0);

  /** Start a focus block for an activity: logs a focus session once per activity. */
  const startFocus = (a: DayActivity) => {
    addFocusSession({
      date,
      minutes: a.durationMinutes,
      linkedTopicId: a.linkedTopicId ?? null,
      label: a.title,
      linkedActivityId: a.id,
      linkedSessionId: null,
    });
    if (!a.completed) updateActivity(a.id, { actualMinutes: a.durationMinutes });
  };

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
        title="Schedule"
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
              <div key={`${a.id}-${a.date}`} className="space-y-1">
                <TimelineRow
                  activity={a}
                  onDragStart={setDragId}
                  onDropInto={handleDrop}
                  dragOver={dragOverId === a.id}
                  setDragOverId={setDragOverId}
                />
                <div className="flex items-center gap-2 pl-12 text-xs text-muted-foreground">
                  <span>{recurrenceLabel(a)}</span>
                  {a.reminder && a.reminder !== 'none' && (
                    <span>· reminder {a.reminder === 'at_start' ? 'at start' : `${a.reminder} min before`}</span>
                  )}
                  <button
                    onClick={() => startFocus(a)}
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    <Play className="h-3 w-3" /> Log focus ({formatTime12(a.startMinutes).replace(':00', '')})
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <UnsavedTaskSidebar activeDate={date} />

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
