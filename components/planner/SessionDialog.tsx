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
import { useStore } from '@/store/useStore';
import { TimePicker } from '@/components/schedule/TimePicker';
import type { PlannerSession, TrackId, Priority, ReminderOffset } from '@/types';
import { todayStr } from '@/lib/analytics';
import { validateSession } from '@/lib/scheduling';
import { REMINDER_LABELS } from '@/lib/time';

export function SessionDialog({
  session, trigger, defaultDate, defaultStartMinutes,
}: {
  session?: PlannerSession;
  trigger: React.ReactNode;
  defaultDate?: string;
  defaultStartMinutes?: number;
}) {
  const addSession = useStore((s) => s.addPlannerSession);
  const updateSession = useStore((s) => s.updatePlannerSession);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(session?.title ?? '');
  const [trackId, setTrackId] = useState<TrackId>(session?.trackId ?? 'aiml');
  const [date, setDate] = useState(session?.date ?? defaultDate ?? todayStr());
  const [startMinutes, setStartMinutes] = useState(defaultStartMinutes ?? session?.startMinutes ?? 21 * 60 + 30);
  const [duration, setDuration] = useState(String(session?.durationMinutes ?? 45));
  const [priority, setPriority] = useState<Priority>(session?.priority ?? 'medium');
  const [reminder, setReminder] = useState<ReminderOffset>(session?.reminder ?? 'none');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!title.trim()) { setError('Give the session a title.'); return; }
    const dur = parseInt(duration, 10);
    if (!Number.isFinite(dur) || dur < 5) { setError('Duration must be at least 5 minutes.'); return; }
    const err = validateSession(startMinutes, dur);
    if (err) { setError(err); return; }
    const payload = {
      title: title.trim(), trackId, date,
      startMinutes, durationMinutes: dur, priority, reminder,
    };
    if (session) updateSession(session.id, payload);
    else addSession(payload);
    setOpen(false);
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(null); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{session ? 'Edit session' : 'New study session'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ps-title">Title</Label>
            <Input id="ps-title" value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. NumPy and Pandas practice" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ps-track">Career track</Label>
              <Select value={trackId} onValueChange={(v) => setTrackId(v as TrackId)}>
                <SelectTrigger id="ps-track"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="aiml">AI/ML Engineer</SelectItem>
                  <SelectItem value="python">Python / Automation</SelectItem>
                  <SelectItem value="fullstack">Full-Stack Developer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ps-priority">Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                <SelectTrigger id="ps-priority"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ps-date">Date</Label>
              <Input id="ps-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ps-start">Start time</Label>
              <TimePicker id="ps-start" minutes={startMinutes} onChange={setStartMinutes} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ps-dur">Duration (minutes)</Label>
              <Input id="ps-dur" type="number" min={5} step={5} value={duration}
                onChange={(e) => setDuration(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ps-reminder">Reminder</Label>
              <Select value={reminder} onValueChange={(v) => setReminder(v as ReminderOffset)}>
                <SelectTrigger id="ps-reminder"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(REMINDER_LABELS) as ReminderOffset[]).map((r) => (
                    <SelectItem key={r} value={r}>{REMINDER_LABELS[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>{session ? 'Save changes' : 'Add session'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
