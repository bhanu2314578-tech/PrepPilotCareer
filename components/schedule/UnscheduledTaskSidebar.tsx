'use client';

import { useState } from 'react';
import { GripVertical, Trash2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useStore } from '@/store/useStore';
import { SectionCard } from '@/components/shared';
import { TrackBadge } from '@/components/shared';
import { PriorityBadge } from '@/components/shared';
import { fmtMinutes } from '@/lib/analytics';
import { cn } from '@/lib/utils';

/**
 * Sidebar listing tasks that are not on the calendar yet. Drag one onto a day
 * column (or use the schedule button) to turn it into a planned session.
 */
export function UnsavedTaskSidebar({ onDroppedOnDate, activeDate }: { onDroppedOnDate?: (date: string) => void; activeDate?: string }) {
  const tasks = useStore((s) => s.unscheduledTasks);
  const addTask = useStore((s) => s.addUnscheduledTask);
  const updateTask = useStore((s) => s.updateUnscheduledTask);
  const deleteTask = useStore((s) => s.deleteUnscheduledTask);
  const toggleTask = useStore((s) => s.toggleUnscheduledTask);
  const scheduleTask = useStore((s) => s.scheduleUnscheduledTask);
  const [title, setTitle] = useState('');
  const [estimate, setEstimate] = useState('45');

  const pending = tasks.filter((t) => !t.done);

  const submit = () => {
    if (!title.trim()) return;
    const est = parseInt(estimate, 10);
    addTask({ title: title.trim(), estimatedMinutes: Number.isFinite(est) && est >= 5 ? est : 45 });
    setTitle('');
  };

  return (
    <SectionCard
      title="Unscheduled tasks"
      action={<span className="text-xs text-muted-foreground">{pending.length} open</span>}
    >
      <div className="space-y-2">
        {pending.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Everything is planned. Add a task below and drag it onto a day when you are ready.
          </p>
        )}
        {pending.map((t) => (
          <div
            key={t.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'copyMove';
              e.dataTransfer.setData('application/x-unscheduled', t.id);
            }}
            className="group flex cursor-grab items-start gap-2 rounded-lg border p-2.5 active:cursor-grabbing"
          >
            <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-sm font-medium">{t.title}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <TrackBadge trackId={t.trackId} />
                <PriorityBadge priority={t.priority} />
                <span className="text-[11px] text-muted-foreground">{fmtMinutes(t.estimatedMinutes)}</span>
              </div>
              {activeDate && (
                <button
                  onClick={() => {
                    scheduleTask(t.id, activeDate, 21 * 60 + 30);
                    onDroppedOnDate?.(activeDate);
                  }}
                  className="text-[11px] font-medium text-primary underline-offset-2 hover:underline"
                >
                  Schedule for {activeDate}
                </button>
              )}
            </div>
            <button onClick={() => deleteTask(t.id)} aria-label={`Delete ${t.title}`}
              className="opacity-0 transition-opacity group-hover:opacity-100">
              <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
            </button>
          </div>
        ))}

        {tasks.some((t) => t.done) && (
          <div className="border-t pt-2">
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">Completed</p>
            {tasks.filter((t) => t.done).map((t) => (
              <div key={t.id} className="flex items-center justify-between py-0.5">
                <button onClick={() => toggleTask(t.id)} className="truncate text-xs line-through text-muted-foreground">
                  {t.title}
                </button>
                <button onClick={() => deleteTask(t.id)} aria-label="Remove">
                  <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className={cn('flex gap-1.5 border-t pt-2')}>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
            placeholder="New task…"
            className="h-8 text-sm"
          />
          <Input
            value={estimate}
            onChange={(e) => setEstimate(e.target.value)}
            type="number" min={5} step={5}
            className="h-8 w-16 text-sm"
            aria-label="Estimated minutes"
          />
          <Button size="icon" className="h-8 w-8" onClick={submit} aria-label="Add task">
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </SectionCard>
  );
}
