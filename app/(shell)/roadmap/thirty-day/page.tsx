'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, CalendarPlus, SkipForward, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { useStore } from '@/store/useStore';
import { SectionCard, CircularProgress, EmptyState } from '@/components/shared';
import { addDays, daysBetween, fmtDate, todayStr } from '@/lib/analytics';
import { cn } from '@/lib/utils';

export default function ThirtyDayRoadmapPage() {
  const state = useStore();
  const roadmap = useStore((s) => s.roadmap);
  const toggleTask = useStore((s) => s.toggleRoadmapTask);
  const updateDay = useStore((s) => s.updateRoadmapDay);
  const addDay = useStore((s) => s.addRoadmapDay);
  const setAnchor = useStore((s) => s.setRoadmapAnchor);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [newTask, setNewTask] = useState('');
  const [anchorInput, setAnchorInput] = useState(state.roadmapAnchorDate);
  const [showExtend, setShowExtend] = useState(false);

  const doneDays = roadmap.filter((d) => d.tasks.length > 0 && d.tasks.every((t) => t.done)).length;
  const skippedDays = roadmap.filter((d) => d.skipped).length;
  const percent = roadmap.length ? Math.round((doneDays / roadmap.length) * 100) : 0;

  const currentDay = useMemo(() => {
    const elapsed = Math.max(0, daysBetween(state.roadmapAnchorDate, todayStr()));
    return Math.min(roadmap.length, elapsed + 1);
  }, [state.roadmapAnchorDate, roadmap.length]);

  const dayDate = (dayNumber: number) =>
    addDays(state.roadmapAnchorDate, dayNumber - 1);

  const selected = selectedDay ? roadmap.find((d) => d.dayNumber === selectedDay) : null;

  if (selected) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <button onClick={() => setSelectedDay(null)} className="text-sm text-primary hover:underline">
          ← 30-day roadmap
        </button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                {selected.dayNumber}
              </span>
              <h1 className="text-xl font-semibold tracking-tight">{selected.title}</h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Planned for {fmtDate(dayDate(selected.dayNumber))} · Week {Math.ceil(selected.dayNumber / 7)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant={selected.skipped ? 'default' : 'outline'}
              onClick={() => updateDay(selected.dayNumber, { skipped: !selected.skipped })}>
              <SkipForward className="h-3.5 w-3.5" /> {selected.skipped ? 'Unskip' : 'Skip day'}
            </Button>
          </div>
        </div>

        <SectionCard title="Daily learning objectives">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {selected.objectives.map((o, i) => <li key={i}>{o}</li>)}
          </ul>
        </SectionCard>

        <SectionCard title="Tasks">
          <div className="space-y-1.5">
            {selected.tasks.map((t) => (
              <label key={t.id} className="flex items-center gap-2.5 text-sm">
                <Checkbox checked={t.done} onCheckedChange={() => toggleTask(selected.dayNumber, t.id)} />
                <span className={cn(t.done && 'text-muted-foreground line-through')}>{t.label}</span>
              </label>
            ))}
          </div>
          <div className="mt-3 flex items-end gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="new-task">Add task</Label>
              <Input id="new-task" value={newTask} onChange={(e) => setNewTask(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => {
              if (!newTask.trim()) return;
              updateDay(selected.dayNumber, {
                tasks: [...selected.tasks, { id: `${Date.now()}`, label: newTask.trim(), done: false }],
              });
              setNewTask('');
            }}><Plus className="h-3.5 w-3.5" /> Add</Button>
          </div>
        </SectionCard>

        <SectionCard title="Exercise result and notes">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ex-res">How did the exercise go?</Label>
              <Textarea id="ex-res" value={selected.exerciseResult}
                onChange={(e) => updateDay(selected.dayNumber, { exerciseResult: e.target.value })}
                placeholder="e.g. Solved 12/15 programs, struggled with nested loops…" className="min-h-[70px]" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="day-notes">Notes</Label>
              <Textarea id="day-notes" value={selected.notes}
                onChange={(e) => updateDay(selected.dayNumber, { notes: e.target.value })}
                placeholder="Anything to remember about this day…" className="min-h-[60px]" />
            </div>
          </div>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">30-Day Learning Roadmap</h1>
          <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
            A starter curriculum — fully editable, pausable and extendable. It is a guide, not a guarantee
            of job readiness. It coexists with your long-term 50/30/20 track allocation.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <CircularProgress value={percent} size={80} strokeWidth={8} sublabel="complete" />
          <div className="space-y-2 text-sm">
            <p className="font-medium tabular-nums">
              {doneDays}/{roadmap.length} days · {skippedDays} skipped
            </p>
            <p className="text-muted-foreground">Current day: {currentDay}</p>
            <div className="flex items-center gap-1.5">
              <input type="date" value={anchorInput} onChange={(e) => setAnchorInput(e.target.value)}
                className="rounded-md border bg-transparent px-2 py-1 text-xs" aria-label="Day 1 date" />
              <Button size="sm" variant="outline" onClick={() => setAnchor(anchorInput)}>
                <CalendarPlus className="h-3.5 w-3.5" /> Set start
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Progress value={percent} className="h-2" />

      <div className="flex justify-end">
        <Dialog open={showExtend} onOpenChange={setShowExtend}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm"><Plus className="h-4 w-4" /> Add extra day</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Extend the roadmap</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Adds a new editable day after day {roadmap.length}. Use it when assessments reveal knowledge gaps.
            </p>
            <Button onClick={() => { addDay(); setShowExtend(false); }}>Add day {roadmap.length + 1}</Button>
          </DialogContent>
        </Dialog>
      </div>

      {[
        { label: 'Week 1 — Python Fundamentals', range: [1, 7] },
        { label: 'Week 2 — Machine Learning Fundamentals', range: [8, 14] },
        { label: 'Week 3 — NLP and Generative AI', range: [15, 21] },
        { label: 'Week 4 — Backend, Full-Stack and Interviews', range: [22, 30] },
      ].map((week) => {
        const days = roadmap.filter((d) => d.dayNumber >= week.range[0] && d.dayNumber <= week.range[1]);
        if (days.length === 0) return null;
        return (
          <SectionCard key={week.label} title={week.label}>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {days.map((d) => {
                const doneCount = d.tasks.filter((t) => t.done).length;
                const complete = d.tasks.length > 0 && doneCount === d.tasks.length;
                const isCurrent = d.dayNumber === currentDay;
                return (
                  <button key={d.dayNumber} onClick={() => setSelectedDay(d.dayNumber)}
                    className={cn('rounded-lg border p-3 text-left transition-all hover:shadow-md',
                      complete && 'bg-muted/50',
                      d.skipped && 'opacity-50',
                      isCurrent && 'ring-2 ring-primary/50')}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">Day {d.dayNumber}</span>
                      {complete
                        ? <CheckCircle2 className="h-4 w-4 text-success" />
                        : d.skipped
                          ? <SkipForward className="h-4 w-4 text-muted-foreground" />
                          : <Circle className="h-4 w-4 text-muted-foreground/40" />}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm font-medium">{d.title}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <Progress value={d.tasks.length ? (doneCount / d.tasks.length) * 100 : 0} className="h-1 flex-1" />
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {doneCount}/{d.tasks.length}
                      </span>
                    </div>
                    {isCurrent && <Badge className="mt-2 text-[10px]">Today&apos;s target</Badge>}
                  </button>
                );
              })}
            </div>
          </SectionCard>
        );
      })}

      {roadmap.length === 0 && (
        <EmptyState title="Roadmap is empty" description="Restore the demo data from Settings to bring back the 30-day starter curriculum." />
      )}
    </div>
  );
}
