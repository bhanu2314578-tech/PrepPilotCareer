'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/useStore';
import { useCurrentTime } from '@/hooks/useCurrentTime';
import { activitiesForDate } from '@/lib/time';
import { formatTime12 } from '@/lib/time';
import { categoryMeta } from '@/components/shared';
import type { DayActivity, PlannerSession } from '@/types';

export interface WeekItem {
  id: string;
  kind: 'activity' | 'session';
  title: string;
  categoryId: string;
  start: number;
  end: number;
  completed: boolean;
  date: string;
}

export interface DropTarget {
  date: string;
  startMinutes: number;
}

interface WeekViewProps {
  weekStart: string; // yyyy-MM-dd of week's first day
  items: WeekItem[];
  intervalMinutes?: 30 | 60;
  onMoveItem: (id: string, kind: 'activity' | 'session', date: string, startMinutes: number) => 'conflict' | 'ok';
  onResizeItem: (id: string, kind: 'activity' | 'session', durationMinutes: number) => 'conflict' | 'ok';
  onItemClick: (item: WeekItem) => void;
  onSlotClick: (date: string, startMinutes: number) => void;
  onDropUnscheduled?: (taskId: string, date: string, startMinutes: number) => void;
}

const HOUR_HEIGHT = 56; // px per hour
const SNAP = 15; // snap to 15-minute steps

function weekDates(weekStart: string): string[] {
  const out: string[] = [];
  const d = new Date(weekStart + 'T00:00:00');
  for (let i = 0; i < 7; i++) {
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function WeekView({
  weekStart, items, intervalMinutes = 60,
  onMoveItem, onResizeItem, onItemClick, onSlotClick, onDropUnscheduled,
}: WeekViewProps) {
  const profile = useStore((s) => s.profile);
  const time = useCurrentTime();
  const today = time.date;
  const dates = useMemo(() => weekDates(weekStart), [weekStart]);

  // visible hour window: active hours across this week
  const hours = useMemo(() => {
    let minH = 6, maxH = 23;
    for (const date of dates) {
      const day = new Date(date + 'T00:00:00').getDay();
      const isWeekend = day === 0 || day === 6;
      minH = Math.min(minH, Math.floor((isWeekend ? profile.activeHours.weekendStart : profile.activeHours.weekdayStart) / 60));
      maxH = Math.max(maxH, Math.ceil((isWeekend ? profile.activeHours.weekendEnd : profile.activeHours.weekdayEnd) / 60));
    }
    minH = Math.min(minH, 20); // keep evening study visible
    maxH = Math.min(Math.max(maxH, 24), 24);
    return Array.from({ length: maxH - minH }, (_, i) => minH + i);
  }, [dates, profile.activeHours]);
  const startHour = hours[0];
  const gridHeight = hours.length * HOUR_HEIGHT;

  const scrollRef = useRef<HTMLDivElement>(null);
  const didScrollRef = useRef(false);
  useEffect(() => {
    if (didScrollRef.current || !scrollRef.current) return;
    if (dates.includes(today)) {
      const offset = (time.minutes / 60 - startHour) * HOUR_HEIGHT;
      scrollRef.current.scrollTop = Math.max(0, offset - HOUR_HEIGHT * 2);
    }
    didScrollRef.current = true;
  }, [dates, today, time.minutes, startHour]);

  const [drag, setDrag] = useState<{
    id: string; kind: 'activity' | 'session'; grabOffsetMin: number; duration: number; width?: number; mode: 'move' | 'resize';
  } | null>(null);
  const [preview, setPreview] = useState<DropTarget | null>(null);

  const onDragStart = (
    e: React.DragEvent, item: WeekItem, mode: 'move' | 'resize',
    grabOffsetMin: number, itemHeightPx: number
  ) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', item.id);
    setDrag({
      id: item.id, kind: item.kind, grabOffsetMin, duration: item.end - item.start,
      width: mode === 'resize' ? itemHeightPx : undefined, mode,
    });
  };

  const dropAt = (e: React.DragEvent, date: string): { startMinutes: number } => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const y = e.clientY - rect.top;
    let minutes = startHour * 60 + Math.round((y / HOUR_HEIGHT) * 60 / SNAP) * SNAP;
    if (drag && drag.mode === 'move') minutes -= drag.grabOffsetMin;
    const dur = drag?.duration ?? 30;
    minutes = Math.max(0, Math.min(24 * 60 - dur, minutes));
    return { startMinutes: minutes };
  };

  const handleDrop = (e: React.DragEvent, date: string) => {
    e.preventDefault();
    const unscheduledId = e.dataTransfer.getData('application/x-unscheduled');
    const { startMinutes } = dropAt(e, date);
    if (unscheduledId && onDropUnscheduled) {
      onDropUnscheduled(unscheduledId, date, startMinutes);
      setPreview(null);
      setDrag(null);
      return;
    }
    if (!drag) return;
    if (drag.mode === 'resize') {
      const duration = Math.max(15, Math.round((drag.width ?? 0) / HOUR_HEIGHT * 60 / SNAP) * SNAP);
      onResizeItem(drag.id, drag.kind, duration);
    } else {
      onMoveItem(drag.id, drag.kind, date, startMinutes);
    }
    setPreview(null);
    setDrag(null);
  };

  const nowLineVisible = dates.includes(today);
  const nowTop = (time.minutes / 60 - startHour) * HOUR_HEIGHT;

  return (
    <div className="rounded-xl border bg-card">
      <div className="grid" style={{ gridTemplateColumns: '56px repeat(7, minmax(0, 1fr))' }}>
        {/* header row */}
        <div />
        {dates.map((date) => {
          const d = new Date(date + 'T00:00:00');
          const isToday = date === today;
          return (
            <div key={date} className={cn('border-b border-l px-1 py-2 text-center', isToday && 'bg-primary/5')}>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                {d.toLocaleDateString('en-US', { weekday: 'short' })}
              </p>
              <p className={cn('text-sm font-semibold', isToday && 'text-primary')}>{d.getDate()}</p>
            </div>
          );
        })}
      </div>

      <div ref={scrollRef} className="max-h-[70vh] overflow-y-auto">
        <div className="relative grid" style={{ gridTemplateColumns: '56px repeat(7, minmax(0, 1fr))' }}>
          {/* hour gutter */}
          <div className="relative">
            {hours.map((h) => (
              <div key={h} className="relative" style={{ height: HOUR_HEIGHT }}>
                <span className="absolute -top-2 right-1 text-[10px] text-muted-foreground tabular-nums">
                  {formatTime12(h * 60).replace(':00', '')}
                </span>
              </div>
            ))}
          </div>

          {/* day columns */}
          {dates.map((date) => {
            const dayItems = items.filter((it) => it.date === date);
            const isToday = date === today;
            const isWeekend = [0, 6].includes(new Date(date + 'T00:00:00').getDay());
            return (
              <div
                key={date}
                className={cn('relative border-l', isToday && 'bg-primary/[0.04]', isWeekend && !isToday && 'bg-muted/30')}
                style={{ height: gridHeight }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (drag) setPreview({ date, ...dropAt(e, date) });
                }}
                onDragLeave={() => setPreview((p) => (p?.date === date ? null : p))}
                onDrop={(e) => handleDrop(e, date)}
                onClick={(e) => {
                  if (drag) return;
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const y = e.clientY - rect.top;
                  const snapped = startHour * 60 + Math.round((y / HOUR_HEIGHT) * 60 / SNAP) * SNAP;
                  onSlotClick(date, Math.min(snapped, 23 * 60 + 45));
                }}
              >
                {/* hour lines */}
                {hours.map((h, i) => (
                  <div
                    key={h}
                    className={cn('absolute w-full border-t', (h % intervalMinutes === 0 ? 'border-border' : 'border-border/40'))}
                    style={{ top: i * HOUR_HEIGHT + (h % intervalMinutes === 0 ? 0 : HOUR_HEIGHT / 2) }}
                  />
                ))}
                {/* now line */}
                {isToday && nowLineVisible && (
                  <div className="pointer-events-none absolute z-20 w-full" style={{ top: nowTop }}>
                    <div className="relative h-px bg-red-500">
                      <span className="absolute -left-1 -top-[3px] h-1.5 w-1.5 rounded-full bg-red-500" />
                    </div>
                  </div>
                )}
                {/* items */}
                {dayItems.map((item) => {
                  const top = (item.start / 60 - startHour) * HOUR_HEIGHT;
                  const height = Math.max(20, ((item.end - item.start) / 60) * HOUR_HEIGHT - 2);
                  const meta = categoryMeta(item.categoryId);
                  const isDragging = drag?.id === item.id;
                  return (
                    <div
                      key={`${item.kind}-${item.id}`}
                      draggable
                      onDragStart={(e) => onDragStart(e, item, 'move', 0, height)}
                      onClick={(e) => { e.stopPropagation(); if (!isDragging) onItemClick(item); }}
                      className={cn(
                        'absolute left-0.5 right-0.5 z-10 overflow-hidden rounded-md border px-1.5 py-1 text-left cursor-pointer transition-opacity',
                        isDragging && 'opacity-40'
                      )}
                      style={{
                        top, height,
                        backgroundColor: `${meta.color}1f`,
                        borderColor: `${meta.color}66`,
                      }}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <p className={cn('truncate text-[11px] font-medium leading-tight', item.completed && 'line-through opacity-60')}>
                          {item.title}
                        </p>
                        <div
                          draggable
                          onDragStart={(e) => onDragStart(e, item, 'resize', 0, height)}
                          className="shrink-0 cursor-ns-resize rounded px-0.5 hover:bg-black/10"
                          title="Drag bottom edge to resize"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="block h-1 w-3 rounded-full" style={{ backgroundColor: meta.color }} />
                        </div>
                      </div>
                      <p className="text-[10px] leading-tight text-muted-foreground tabular-nums">
                        {formatTime12(item.start).replace(':00', '')} – {formatTime12(item.end).replace(':00', '')}
                      </p>
                    </div>
                  );
                })}
                {/* drop preview */}
                {preview?.date === date && drag && (
                  <div
                    className="pointer-events-none absolute left-0.5 right-0.5 z-30 rounded-md border-2 border-dashed border-primary/60 bg-primary/10"
                    style={{
                      top: (preview.startMinutes / 60 - startHour) * HOUR_HEIGHT,
                      height: Math.max(16, (drag.mode === 'resize' ? (drag.width ?? 0) : (drag.duration / 60) * HOUR_HEIGHT) - 2),
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Build WeekItems from store collections for a set of dates. */
export function buildWeekItems(dates: string[], activities: DayActivity[], sessions: PlannerSession[]): WeekItem[] {
  const out: WeekItem[] = [];
  for (const date of dates) {
    for (const a of activitiesForDate(activities, date)) {
      out.push({
        id: a.id, kind: 'activity', title: a.title, categoryId: a.categoryId,
        start: a.startMinutes, end: a.startMinutes + a.durationMinutes,
        completed: a.completed, date,
      });
    }
    for (const ps of sessions) {
      if (ps.date !== date) continue;
      out.push({
        id: ps.id, kind: 'session', title: ps.title,
        categoryId: ps.categoryId ?? 'aiml',
        start: ps.startMinutes, end: ps.startMinutes + ps.durationMinutes,
        completed: ps.completed, date,
      });
    }
  }
  return out;
}
