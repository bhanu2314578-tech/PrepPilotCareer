'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Timer as TimerIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { todayStr } from '@/lib/analytics';
import { playChime } from '@/lib/time';

type Mode = 'focus' | 'short' | 'long';
const DURATIONS: Record<Mode, number> = { focus: 25, short: 5, long: 15 };

export function FocusTimerWidget({ collapsed = false }: { collapsed?: boolean }) {
  const [mode, setMode] = useState<Mode>('focus');
  const [remaining, setRemaining] = useState(DURATIONS.focus * 60);
  const [running, setRunning] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('25');
  const [linkedTopic, setLinkedTopic] = useState('');
  const [linkedTopicId, setLinkedTopicId] = useState('none');
  const [linkedActivityId, setLinkedActivityId] = useState('none');
  const [soundOn, setSoundOn] = useState(true);
  const startedRef = useRef(DURATIONS.focus * 60);
  const addFocusSession = useStore((s) => s.addFocusSession);
  const topics = useStore((s) => s.topics);
  const activities = useStore((s) => s.activities);

  const finishRef = useRef<{ label: string; topicId: string | null; activityId: string | null }>({
    label: '', topicId: null, activityId: null,
  });

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          setRunning(false);
          // duplicate guard: the store skips a second record for the same activity link
          addFocusSession({
            date: todayStr(),
            minutes: Math.round(startedRef.current / 60),
            linkedTopicId: finishRef.current.topicId,
            label: finishRef.current.label || linkedTopic || 'Focus session',
            linkedActivityId: finishRef.current.activityId,
            linkedSessionId: null,
          });
          if (soundOn) playChime();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [running, addFocusSession, linkedTopic, soundOn]);

  const setModeAndReset = (m: Mode) => {
    setMode(m);
    setRemaining(DURATIONS[m] * 60);
    startedRef.current = DURATIONS[m] * 60;
    setRunning(false);
  };

  const reset = () => {
    setRemaining(DURATIONS[mode] * 60);
    startedRef.current = DURATIONS[mode] * 60;
    setRunning(false);
  };

  const applyCustom = () => {
    const mins = Math.max(1, Math.min(180, parseInt(customMinutes, 10) || 25));
    setRemaining(mins * 60);
    startedRef.current = mins * 60;
    setRunning(false);
    setCustomOpen(false);
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const total = startedRef.current || 1;
  const pct = ((total - remaining) / total) * 100;
  const size = collapsed ? 40 : 96;
  const stroke = collapsed ? 4 : 8;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;

  const ring = (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          stroke="hsl(var(--primary))" className="transition-all duration-500"
        />
      </svg>
      <span className={cn('absolute tabular-nums', collapsed ? 'text-[11px] font-semibold' : 'text-xl font-semibold')}>
        {collapsed ? `${mm}:${ss}` : `${mm}:${ss}`}
      </span>
    </div>
  );

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-1">
        {ring}
        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setRunning((r) => !r)}
          aria-label={running ? 'Pause timer' : 'Start timer'}>
          {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <TimerIcon className="h-3.5 w-3.5" /> Focus timer
        </div>
        <button
          onClick={() => setSoundOn((s) => !s)}
          className={cn('rounded px-1.5 py-0.5 text-[10px] transition-colors', soundOn ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted')}
          aria-pressed={soundOn}
        >
          {soundOn ? 'Sound on' : 'Sound off'}
        </button>
      </div>
      <div className="flex justify-center">{ring}</div>
      <div className="mt-3 flex gap-1">
        <Button size="sm" variant={running ? 'secondary' : 'default'} className="flex-1"
          onClick={() => setRunning((r) => !r)}>
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span className="ml-1">{running ? 'Pause' : remaining === startedRef.current ? 'Start' : 'Resume'}</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={reset} aria-label="Reset timer">
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div className="mt-2 flex gap-1">
        {(['focus', 'short', 'long'] as Mode[]).map((m) => (
          <button key={m} onClick={() => setModeAndReset(m)}
            className={`flex-1 rounded-md px-1 py-1 text-[11px] transition-colors ${
              mode === m ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-muted'
            }`}>
            {m === 'focus' ? '25m' : m === 'short' ? '5m' : '15m'}
          </button>
        ))}
        <Dialog open={customOpen} onOpenChange={setCustomOpen}>
          <DialogTrigger asChild>
            <button className="flex-1 rounded-md px-1 py-1 text-[11px] text-muted-foreground hover:bg-muted">
              Custom
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader><DialogTitle>Custom focus duration</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="timer-mins">Minutes (1–180)</Label>
                <Input id="timer-mins" type="number" min={1} max={180} value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timer-topic">Link to topic (optional)</Label>
                <Select value={linkedTopicId} onValueChange={setLinkedTopicId}>
                  <SelectTrigger id="timer-topic"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {topics.slice(0, 100).map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timer-activity">Link to scheduled activity (optional)</Label>
                <Select value={linkedActivityId} onValueChange={setLinkedActivityId}>
                  <SelectTrigger id="timer-activity"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {activities.slice(0, 100).map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={() => {
                finishRef.current = {
                  label: linkedTopic,
                  topicId: linkedTopicId === 'none' ? null : linkedTopicId,
                  activityId: linkedActivityId === 'none' ? null : linkedActivityId,
                };
                applyCustom();
              }}>Set duration</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
