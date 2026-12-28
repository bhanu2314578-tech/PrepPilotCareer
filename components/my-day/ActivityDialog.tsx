'use client';

import { useState } from 'react';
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
import { Pencil, Trash2, CalendarClock, ClipboardCheck } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { categoryMeta } from '@/components/shared';
import { ALL_CATEGORIES } from '@/components/shared';
import { TimePicker } from '@/components/schedule/TimePicker';
import type { ActivityCategoryId, DayActivity, ReminderOffset } from '@/types';
import { cn } from '@/lib/utils';
import { validateSession } from '@/lib/scheduling';
import { minutesToTime, fmtMinutes } from '@/lib/analytics';
import { REMINDER_LABELS, activityOccursOn } from '@/lib/time';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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
  const [startMinutes, setStartMinutes] = useState(activity?.startMinutes ?? 21 * 60 + 30);
  const [duration, setDuration] = useState(String(activity?.durationMinutes ?? 45));
  const [recurring, setRecurring] = useState<DayActivity['recurring']>(activity?.recurring ?? 'none');
  const [weekdays, setWeekdays] = useState<number[]>(activity?.weekdays ?? [1, 2, 3, 4, 5]);
  const [linkedTopicId, setLinkedTopicId] = useState(activity?.linkedTopicId ?? 'none');
  const [reminder, setReminder] = useState<ReminderOffset>(activity?.reminder ?? 'none');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!title.trim()) { setError('Please give the activity a name.'); return; }
    const dur = parseInt(duration, 10);
    if (!Number.isFinite(dur) || dur < 5) { setError('Duration must be at least 5 minutes.'); return; }
    const err = validateSession(startMinutes, dur);
    if (err) { setError(err); return; }
    if (recurring === 'weekly' && weekdays.length === 0) {
      setError('Pick at least one day of the week.');
      return;
    }
    const payload = {
      title: title.trim(), categoryId,
      startMinutes, durationMinutes: dur,
      recurring: recurring as DayActivity['recurring'],
      weekdays: recurring === 'weekly' ? weekdays : undefined,
      linkedTopicId: linkedTopicId === 'none' ? null : linkedTopicId,
      reminder,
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
                  {ALL_CATEGORIES.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-reminder">Reminder</Label>
              <Select value={reminder} onValueChange={(v) => setReminder(v as ReminderOffset)}>
                <SelectTrigger id="act-reminder"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(REMINDER_LABELS) as ReminderOffset[]).map((r) => (
                    <SelectItem key={r} value={r}>{REMINDER_LABELS[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-start">Start time</Label>
              <TimePicker id="act-start" minutes={startMinutes} onChange={setStartMinutes} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="act-dur">Duration (minutes)</Label>
              <Input id="act-dur" type="number" min={5} step={5} value={duration}
                onChange={(e) => setDuration(e.target.value)} />
            </div>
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
                <SelectItem value="weekly">Selected days of the week</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {recurring === 'weekly' && (
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_LABELS.map((label, day) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setWeekdays((prev) =>
                    prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day])}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-xs transition-colors',
                    weekdays.includes(day) ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-accent'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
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

  const dayActivities = activities.filter((a) => activityOccursOn(a, date));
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
  const meta = categoryMeta(activity.categoryId);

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
              {recurrenceLabel(activity)}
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

export function recurrenceLabel(a: DayActivity): string {
  if (a.recurring === 'weekday') return 'Weekdays';
  if (a.recurring === 'weekend') return 'Weekends';
  if (a.recurring === 'daily') return 'Daily';
  if (a.recurring === 'weekly') {
    const labels = (a.weekdays ?? []).map((d) => WEEKDAY_LABELS[d]);
    return labels.length ? labels.join(', ') : 'Custom days';
  }
  return 'Once';
}
