'use client';

import { useMemo, useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Pencil, Trash2, CalendarClock, ClipboardCheck } from 'lucide-react';
import { useStore, uid } from '@/store/useStore';
import { CATEGORY_META } from '@/components/shared';
import type { ActivityCategoryId, DayActivity } from '@/types';
import { cn } from '@/lib/utils';
import { validateSession, timeToMinutes } from '@/lib/scheduling';
import { minutesToTime, todayStr, fmtMinutes } from '@/lib/analytics';

const CATEGORY_KEYS = Object.keys(CATEGORY_META) as ActivityCategoryId[];

export function ActivityDialog({
  activity, date, trigger,
}: {
  activity?: DayActivity;
  date: string;
  trigger: React.ReactNode;
}) {
  const addActivity = useStore((s) => s.addActivity);
  const updateActivity = useStore((s) => s.updateActivity);
  const topics = useStore((s) => s.topics);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(activity?.title ?? '');
  const [categoryId, setCategoryId] = useState<ActivityCategoryId>(activity?.categoryId ?? 'aiml');
  const [startTime, setStartTime] = useState(
    minutesToTime(activity?.startMinutes ?? 21 * 60 + 30)
  );
  const [duration, setDuration] = useState(String(activity?.durationMinutes ?? 45));
  const [recurring, setRecurring] = useState<DayActivity['recurring']>(activity?.recurring ?? 'none');
  const [linkedTopicId, setLinkedTopicId] = useState(activity?.linkedTopicId ?? 'none');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!title.trim()) { setError('Please give the activity a name.'); return; }
    const dur = parseInt(duration, 10);
    if (!Number.isFinite(dur) || dur < 5) { setError('Duration must be at least 5 minutes.'); return; }
    const start = timeToMinutes(startTime);
    const err = validateSession(start, dur);
    if (err) { setError(err); return; }
    const payload = {
      title: title.trim(), categoryId,
      startMinutes: start, durationMinutes: dur,
      recurring: recurring as DayActivity['recurring'],
      linkedTopicId: linkedTopicId === 'none' ? null : linkedTopicId,
    };
    if (activity) updateActivity(activity.id, payload);
    else addActivity({ ...payload, date });
    setOpen(false);
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(null); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{activity ? 'Edit activity' : 'New activity'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="act-title">Name</Label>
            <Input id="act-title" value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Concept learning" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="act-cat">Category</Label>
              <Select value={categoryId} onValueChange={(v) => setCategoryId(v as ActivityCategoryId)}>
                <SelectTrigger id="act-cat"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORY_KEYS.map((c) => (
                    <SelectItem key={c} value={c}>{CATEGORY_META[c].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-recur">Repeats</Label>
              <Select value={recurring} onValueChange={(v) => setRecurring(v as DayActivity['recurring'])}>
                <SelectTrigger id="act-recur"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Once</SelectItem>
                  <SelectItem value="daily">Every day</SelectItem>
                  <SelectItem value="weekday">Weekdays</SelectItem>
                  <SelectItem value="weekend">Weekends</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-start">Start time</Label>
              <Input id="act-start" type="time" value={startTime}
                onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-dur">Duration (minutes)</Label>
              <Input id="act-dur" type="number" min={5} step={5} value={duration}
                onChange={(e) => setDuration(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="act-topic">Linked topic (optional)</Label>
            <Select value={linkedTopicId} onValueChange={setLinkedTopicId}>
              <SelectTrigger id="act-topic"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {topics.slice(0, 100).map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>
            {activity ? 'Save changes' : 'Add activity'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DailyReviewDialog({ date }: { date: string }) {
  const dailyReviews = useStore((s) => s.dailyReviews);
  const saveDailyReview = useStore((s) => s.saveDailyReview);
  const activities = useStore((s) => s.activities);
  const sessions = useStore((s) => s.plannerSessions);
  const [open, setOpen] = useState(false);

  const existing = dailyReviews.find((r) => r.date === date);
  const [form, setForm] = useState({
    plannedSummary: existing?.plannedSummary ?? '',
    completedSummary: existing?.completedSummary ?? '',
    missedSummary: existing?.missedSummary ?? '',
    learnedToday: existing?.learnedToday ?? '',
    difficultConcepts: existing?.difficultConcepts ?? '',
    reviseTomorrow: existing?.reviseTomorrow ?? '',
  });

  const dayActivities = activities.filter((a) => a.date === date || a.recurring === 'weekday');
  const missed = dayActivities.filter((a) => !a.completed).length +
    sessions.filter((s) => s.date === date && !s.completed).length;

  const fields: { key: keyof typeof form; label: string; placeholder: string }[] = [
    { key: 'plannedSummary', label: 'What did I plan?', placeholder: 'Sessions and topics planned today…' },
    { key: 'completedSummary', label: 'What did I complete?', placeholder: 'What went well…' },
    { key: 'missedSummary', label: 'What did I miss?', placeholder: 'Sessions or topics that slipped…' },
    { key: 'learnedToday', label: 'What did I learn?', placeholder: 'New insights, aha moments…' },
    { key: 'difficultConcepts', label: 'Which concepts were difficult?', placeholder: 'Concepts that felt shaky…' },
    { key: 'reviseTomorrow', label: 'What should I revise tomorrow?', placeholder: 'Topics to revisit…' },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o && existing) setForm({ ...existing }); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <ClipboardCheck className="h-4 w-4" /> Daily review
          {missed > 0 && <span className="ml-2 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning">{missed} pending</span>}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>Daily review — {date}</DialogTitle></DialogHeader>
        {missed > 0 && (
          <p className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
            {missed} session{missed > 1 ? 's are' : ' is'} incomplete. Missed sessions are never auto-completed —
            reschedule them below or in the planner.
          </p>
        )}
        <div className="space-y-3">
          {fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`review-${f.key}`}>{f.label}</Label>
              <textarea
                id={`review-${f.key}`}
                className="min-h-[60px] w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                value={form[f.key]}
                placeholder={f.placeholder}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              />
            </div>
          ))}
          <Button className="w-full" onClick={() => { saveDailyReview({ date, ...form }); setOpen(false); }}>
            Save review
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TimelineRow({
  activity, onDragStart, onDropInto, dragOver, setDragOverId,
}: {
  activity: DayActivity;
  onDragStart: (id: string) => void;
  onDropInto: (targetId: string) => void;
  dragOver: boolean;
  setDragOverId: (id: string | null) => void;
}) {
  const toggleCompleted = useStore((s) => s.toggleActivityCompleted);
  const deleteActivity = useStore((s) => s.deleteActivity);
  const meta = CATEGORY_META[activity.categoryId];

  return (
    <div
      draggable
      onDragStart={() => onDragStart(activity.id)}
      onDragOver={(e) => { e.preventDefault(); setDragOverId(activity.id); }}
      onDragLeave={() => setDragOverId(null)}
      onDrop={(e) => { e.preventDefault(); onDropInto(activity.id); }}
      className={cn(
        'group flex cursor-grab items-center gap-3 rounded-lg border p-3 transition-all active:cursor-grabbing',
        dragOver && 'border-primary ring-2 ring-primary/30',
        activity.completed && 'bg-muted/50'
      )}
    >
      <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: meta.color }} />
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm font-medium', activity.completed && 'line-through text-muted-foreground')}>
          {activity.title}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {minutesToTime(activity.startMinutes)} – {minutesToTime(activity.startMinutes + activity.durationMinutes)}
          </span>
          <span>· {meta.label}</span>
          {activity.recurring && activity.recurring !== 'none' && (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="h-3 w-3" />
              {activity.recurring === 'weekday' ? 'Weekdays' : activity.recurring === 'weekend' ? 'Weekends' : 'Daily'}
            </span>
          )}
          {activity.actualMinutes > 0 && <span>· {fmtMinutes(activity.actualMinutes)} logged</span>}
        </div>
      </div>
      <Checkbox
        checked={activity.completed}
        onCheckedChange={() => toggleCompleted(activity.id)}
        aria-label={`Mark ${activity.title} ${activity.completed ? 'incomplete' : 'complete'}`}
        className="mr-1"
      />
      <ActivityDialog activity={activity} date={activity.date} trigger={
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Edit ${activity.title}`}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      } />
      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"
        onClick={() => deleteActivity(activity.id)} aria-label={`Delete ${activity.title}`}>
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

