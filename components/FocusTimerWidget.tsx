'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Timer as TimerIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { todayStr } from '@/lib/analytics';

type Mode = 'focus' | 'short' | 'long';
const DURATIONS: Record<Mode, number> = { focus: 25, short: 5, long: 15 };

export function FocusTimerWidget({ collapsed = false }: { collapsed?: boolean }) {
  const [mode, setMode] = useState<Mode>('focus');
  const [remaining, setRemaining] = useState(DURATIONS.focus * 60);
  const [running, setRunning] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('25');
  const [linkedTopic, setLinkedTopic] = useState('');
  const startedRef = useRef(DURATIONS.focus * 60);
  const addFocusSession = useStore((s) => s.addFocusSession);

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          setRunning(false);
          addFocusSession({
            date: todayStr(), minutes: Math.round(startedRef.current / 60),
            linkedTopicId: null, label: linkedTopic || 'Focus session',
          });
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [running, addFocusSession, linkedTopic]);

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
  const pct = startedRef.current > 0 ? ((startedRef.current - remaining) / startedRef.current) * 100 : 0;

  return (
    <div className="rounded-lg border bg-card p-3">
      {!collapsed && (
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <TimerIcon className="h-3.5 w-3.5" /> Focus timer
        </div>
      )}
      <div className={cnTime(collapsed)}>
        {mm}:{ss}
      </div>
      {!collapsed && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className={cn('mt-3 flex gap-1', collapsed && 'flex-col')}>
        <Button size="sm" variant={running ? 'secondary' : 'default'} className="flex-1"
          onClick={() => setRunning((r) => !r)}>
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {!collapsed && <span className="ml-1">{running ? 'Pause' : remaining === startedRef.current ? 'Start' : 'Resume'}</span>}
        </Button>
        <Button size="sm" variant="ghost" onClick={reset} aria-label="Reset timer">
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
      </div>
      {!collapsed && (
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
                  <Label htmlFor="timer-topic">Link to topic or task (optional)</Label>
                  <Input id="timer-topic" value={linkedTopic} onChange={(e) => setLinkedTopic(e.target.value)}
                    placeholder="e.g. NumPy practice" />
                </div>
                <Button className="w-full" onClick={applyCustom}>Set duration</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
}

function cnTime(collapsed: boolean) {
  return collapsed
    ? 'text-center text-sm font-semibold tabular-nums'
    : 'text-2xl font-semibold tabular-nums';
}
