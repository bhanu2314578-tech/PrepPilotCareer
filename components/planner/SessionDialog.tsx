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
import type { PlannerSession, TrackId, Priority } from '@/types';
import { minutesToTime, todayStr } from '@/lib/analytics';
import { validateSession, timeToMinutes } from '@/lib/scheduling';

export function SessionDialog({
  session, trigger, defaultDate,
}: {
  session?: PlannerSession;
  trigger: React.ReactNode;
  defaultDate?: string;
}) {
  const addSession = useStore((s) => s.addPlannerSession);
  const updateSession = useStore((s) => s.updatePlannerSession);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(session?.title ?? '');
  const [trackId, setTrackId] = useState<TrackId>(session?.trackId ?? 'aiml');
  const [date, setDate] = useState(session?.date ?? defaultDate ?? todayStr());
  const [startTime, setStartTime] = useState(minutesToTime(session?.startMinutes ?? 21 * 60 + 30));
  const [duration, setDuration] = useState(String(session?.durationMinutes ?? 45));
  const [priority, setPriority] = useState<Priority>(session?.priority ?? 'medium');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!title.trim()) { setError('Give the session a title.'); return; }
    const dur = parseInt(duration, 10);
    if (!Number.isFinite(dur) || dur < 5) { setError('Duration must be at least 5 minutes.'); return; }
    const err = validateSession(timeToMinutes(startTime), dur);
    if (err) { setError(err); return; }
    const payload = {
      title: title.trim(), trackId, date,
      startMinutes: timeToMinutes(startTime), durationMinutes: dur, priority,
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
              <Input id="ps-start" type="time" value={startTime}
                onChange={(e) => setStartTime(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ps-dur">Duration (minutes)</Label>
            <Input id="ps-dur" type="number" min={5} step={5} value={duration}
              onChange={(e) => setDuration(e.target.value)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>{session ? 'Save changes' : 'Add session'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
