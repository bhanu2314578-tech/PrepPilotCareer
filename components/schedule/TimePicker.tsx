'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useStore } from '@/store/useStore';
import { formatTime12 } from '@/lib/time';
import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TimePickerProps {
  minutes: number; // minutes from midnight
  onChange: (minutes: number) => void;
  format?: 12 | 24;
  id?: string;
  className?: string;
}

const QUICK = [
  { label: '6 AM', value: 6 * 60 },
  { label: '9 AM', value: 9 * 60 },
  { label: '12 PM', value: 12 * 60 },
  { label: '5 PM', value: 17 * 60 },
  { label: '7 PM', value: 19 * 60 },
  { label: '9 PM', value: 21 * 60 },
  { label: '9:30 PM', value: 21 * 60 + 30 },
  { label: '10 PM', value: 22 * 60 },
];

export function TimePicker({ minutes, onChange, format, id, className }: TimePickerProps) {
  const storeFormat = useStore((s) => s.profile.timeFormat);
  const fmt = format ?? storeFormat;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const label = fmt === 12 ? formatTime12(minutes) : `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);
  const minuteOptions = [0, 15, 30, 45];

  const setFromParts = (h: number, m: number) => {
    const clampedH = Math.min(23, Math.max(0, h));
    const clampedM = Math.min(59, Math.max(0, m));
    onChange(clampedH * 60 + clampedM);
  };

  const applyDraft = () => {
    const t = draft.trim();
    if (!t) { setDraft(''); return; }
    const m12 = t.match(/^(\d{1,2}):?(\d{2})?\s*(am|pm)?$/i);
    if (m12) {
      let h = Number(m12[1]);
      const m = Number(m12[2] ?? '0');
      const suffix = m12[3]?.toLowerCase();
      if (suffix === 'pm' && h < 12) h += 12;
      if (suffix === 'am' && h === 12) h = 0;
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) { setFromParts(h, m); setDraft(''); return; }
    }
    setDraft('');
  };

  const h24 = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  const isPM = h24 >= 12;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" className="w-full justify-start gap-2 font-normal">
            <Clock className="h-4 w-4 text-muted-foreground" />
            {label}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-3" align="start">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={applyDraft}
            onKeyDown={(e) => { if (e.key === 'Enter') applyDraft(); }}
            placeholder={fmt === 12 ? 'Type "7:30 pm" or "19:30"' : 'Type "19:30"'}
            className="mb-2 h-8"
          />
          <div className="flex flex-wrap gap-1 mb-2">
            {QUICK.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => onChange(q.value)}
                className="rounded-md border px-1.5 py-0.5 text-xs hover:bg-accent"
              >
                {q.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <select
              aria-label="Hour"
              className="h-8 flex-1 rounded-md border bg-background px-2 text-sm"
              value={h24}
              onChange={(e) => setFromParts(Number(e.target.value), m)}
            >
              {hours.map((h) => (
                <option key={h} value={h}>
                  {fmt === 12 ? (h % 12 === 0 ? 12 : h % 12) : String(h).padStart(2, '0')}
                </option>
              ))}
            </select>
            <select
              aria-label="Minute"
              className="h-8 flex-1 rounded-md border bg-background px-2 text-sm"
              value={minuteOptions.includes(m) ? m : -1}
              onChange={(e) => setFromParts(h24, Number(e.target.value))}
            >
              {minuteOptionList(m).map((mo) => (
                <option key={mo.value} value={mo.value}>{mo.label}</option>
              ))}
            </select>
            {fmt === 12 && (
              <button
                type="button"
                onClick={() => setFromParts(isPM ? h24 - 12 : h24 + 12, m)}
                className="h-8 rounded-md border px-2 text-xs font-medium hover:bg-accent"
                aria-label={`Switch to ${isPM ? 'AM' : 'PM'}`}
              >
                {isPM ? 'PM' : 'AM'}
              </button>
            )}
          </div>
          {fmt === 12 && (
            <p className="mt-2 text-xs text-muted-foreground">
              {h12}:{String(m).padStart(2, '0')} {isPM ? 'PM' : 'AM'} — tap the button to switch AM/PM, or pick 15-minute steps.
            </p>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

function minuteOptionList(current: number): { value: number; label: string }[] {
  const base = [0, 15, 30, 45].map((v) => ({ value: v, label: String(v).padStart(2, '0') }));
  if (!base.some((b) => b.value === current)) {
    base.push({ value: current, label: String(current).padStart(2, '0') });
    base.sort((a, b) => a.value - b.value);
  }
  return base;
}
