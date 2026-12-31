'use client';

import { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Trash2, Sun, Moon, BellRing, ShieldAlert, FileSpreadsheet, FileText, CalendarDays, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useStore, useTheme } from '@/store/useStore';
import { exportToJSON, importFromJSON } from '@/lib/storage';
import { SectionCard } from '@/components/shared';
import { TimePicker } from '@/components/schedule/TimePicker';
import { ACTIVE_HOUR_PRESETS, askNotificationPermission } from '@/lib/time';
import { studyPlanCSV, scheduleCSV, insightsCSV, printProgressReportPDF, downloadCSV } from '@/lib/export';

export default function SettingsPage() {
  const state = useStore();
  const updateProfile = useStore((s) => s.updateProfile);
  const updateAllocations = useStore((s) => s.updateAllocations);
  const replaceAll = useStore((s) => s.replaceAll);
  const resetDemo = useStore((s) => s.resetDemo);
  const clearAll = useStore((s) => s.clearAll);
  const { theme, setTheme } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  const download = () => {
    const blob = new Blob([exportToJSON(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `preppilot-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ kind: 'success', text: 'Backup downloaded.' });
  };

  const onFile = async (file: File) => {
    try {
      const text = await file.text();
      const imported = importFromJSON(text);
      replaceAll(imported);
      setMessage({ kind: 'success', text: 'Backup restored successfully.' });
    } catch {
      setMessage({ kind: 'error', text: 'That file could not be read as a PrepPilot backup.' });
    }
  };

  const p = state.profile;
  const [notifPermission, setNotifPermission] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied'
  );

  const applyPreset = (key: (typeof ACTIVE_HOUR_PRESETS)[number]['key']) => {
    const preset = ACTIVE_HOUR_PRESETS.find((x) => x.key === key);
    if (!preset) return;
    updateProfile({
      activeHours: {
        preset: preset.key,
        weekdayStart: preset.weekdayStart, weekdayEnd: preset.weekdayEnd,
        weekendStart: preset.weekendStart, weekendEnd: preset.weekendEnd,
      },
    });
  };

  const enableBrowserNotifications = async () => {
    const result = await askNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      updateProfile({ notificationPreferences: { ...p.notificationPreferences, browserNotifications: true } });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Personalise PrepPilot and manage your data. Everything is stored in this browser only.
        </p>
      </div>

      {message && (
        <div className={`rounded-lg border p-3 text-sm ${
          message.kind === 'success'
            ? 'border-success/40 bg-success/10 text-success'
            : 'border-destructive/40 bg-destructive/10 text-destructive'
        }`}>
          {message.text}
        </div>
      )}

      <SectionCard title="Profile">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="st-name">Display name</Label>
            <Input id="st-name" value={p.displayName}
              onChange={(e) => updateProfile({ displayName: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-role">Target career role</Label>
            <Input id="st-role" value={p.targetRole}
              onChange={(e) => updateProfile({ targetRole: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-corp">Role</Label>
            <Input id="st-corp" value={p.role} onChange={(e) => updateProfile({ role: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-co">Company</Label>
            <Input id="st-co" value={p.company} onChange={(e) => updateProfile({ company: e.target.value })} />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Career track allocations">
        <div className="space-y-3">
          {state.allocations.map((a, i) => (
            <div key={a.trackId} className="flex items-center justify-between gap-3">
              <span className="w-56 truncate text-sm">{a.name}</span>
              <Input type="number" min={0} max={100} value={a.targetPercent}
                onChange={(e) => {
                  const next = [...state.allocations];
                  next[i] = { ...a, targetPercent: Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)) };
                  updateAllocations(next);
                }}
                className="w-24" aria-label={`${a.name} allocation percent`} />
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            Targets are long-term priorities (currently summing to {
              state.allocations.reduce((s, a) => s + a.targetPercent, 0)
            }%). The scheduler uses them as guidance, not daily quotas.
          </p>
        </div>
      </SectionCard>

      <SectionCard title="Study schedule">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="st-ws">Work start</Label>
            <Input id="st-ws" type="time" value={p.workStartTime}
              onChange={(e) => updateProfile({ workStartTime: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-we">Work end</Label>
            <Input id="st-we" type="time" value={p.workEndTime}
              onChange={(e) => updateProfile({ workEndTime: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-ss">Study start</Label>
            <Input id="st-ss" type="time" value={p.studyStartTime}
              onChange={(e) => updateProfile({ studyStartTime: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-se">Study end</Label>
            <Input id="st-se" type="time" value={p.studyEndTime}
              onChange={(e) => updateProfile({ studyEndTime: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-daily">Daily study target (hours)</Label>
            <Input id="st-daily" type="number" min={0.5} max={12} step={0.5}
              value={p.dailyStudyTargetHours}
              onChange={(e) => updateProfile({ dailyStudyTargetHours: Math.max(0.5, parseFloat(e.target.value) || 2) })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-weekly">Weekly study target (hours)</Label>
            <Input id="st-weekly" type="number" min={1} max={80}
              value={p.weeklyStudyTargetHours}
              onChange={(e) => updateProfile({ weeklyStudyTargetHours: Math.max(1, parseInt(e.target.value, 10) || 15) })} />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Active hours">
        <p className="mb-3 text-xs text-muted-foreground">
          The weekly calendar shows these hours. Pick a preset or fine-tune weekday and weekend times separately.
        </p>
        <div className="mb-4 flex flex-wrap gap-2">
          {ACTIVE_HOUR_PRESETS.map((preset) => (
            <Button key={preset.key} size="sm"
              variant={p.activeHours.preset === preset.key ? 'default' : 'outline'}
              onClick={() => applyPreset(preset.key)}>
              {preset.label}
            </Button>
          ))}
          <Button size="sm"
            variant={p.activeHours.preset === 'custom' ? 'default' : 'outline'}
            onClick={() => updateProfile({ activeHours: { ...p.activeHours, preset: 'custom' } })}>
            Custom
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3 rounded-lg border p-3">
            <p className="text-sm font-medium">Weekdays</p>
            <div className="space-y-1.5">
              <Label>Start</Label>
              <TimePicker minutes={p.activeHours.weekdayStart} format={p.timeFormat}
                onChange={(m) => updateProfile({ activeHours: { ...p.activeHours, weekdayStart: m, preset: 'custom' } })} />
            </div>
            <div className="space-y-1.5">
              <Label>End</Label>
              <TimePicker minutes={p.activeHours.weekdayEnd} format={p.timeFormat}
                onChange={(m) => updateProfile({ activeHours: { ...p.activeHours, weekdayEnd: m, preset: 'custom' } })} />
            </div>
          </div>
          <div className="space-y-3 rounded-lg border p-3">
            <p className="text-sm font-medium">Weekends</p>
            <div className="space-y-1.5">
              <Label>Start</Label>
              <TimePicker minutes={p.activeHours.weekendStart} format={p.timeFormat}
                onChange={(m) => updateProfile({ activeHours: { ...p.activeHours, weekendStart: m, preset: 'custom' } })} />
            </div>
            <div className="space-y-1.5">
              <Label>End</Label>
              <TimePicker minutes={p.activeHours.weekendEnd} format={p.timeFormat}
                onChange={(m) => updateProfile({ activeHours: { ...p.activeHours, weekendEnd: m, preset: 'custom' } })} />
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Appearance and preferences">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Theme</Label>
            <div className="flex gap-2">
              <Button variant={theme === 'light' ? 'default' : 'outline'} size="sm"
                onClick={() => setTheme('light')}>
                <Sun className="h-4 w-4" /> Light
              </Button>
              <Button variant={theme === 'dark' ? 'default' : 'outline'} size="sm"
                onClick={() => setTheme('dark')}>
                <Moon className="h-4 w-4" /> Dark
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-tz">Timezone</Label>
            <Input id="st-tz" value={p.timezone} onChange={(e) => updateProfile({ timezone: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-weekstart">Week starts on</Label>
            <Select value={String(p.weekStartDay)}
              onValueChange={(v) => updateProfile({ weekStartDay: Number(v) as 0 | 1 })}>
              <SelectTrigger id="st-weekstart"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Monday</SelectItem>
                <SelectItem value="0">Sunday</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-timeformat">Time format</Label>
            <Select value={String(p.timeFormat)}
              onValueChange={(v) => updateProfile({ timeFormat: Number(v) as 12 | 24 })}>
              <SelectTrigger id="st-timeformat"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="12">12-hour (AM/PM)</SelectItem>
                <SelectItem value="24">24-hour</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Notifications">
        <div className="space-y-3">
          {([
            ['dailyStudyReminder', 'Daily study reminder'],
            ['dailyRevisionReminder', 'Daily revision reminder'],
            ['mockInterviewReminders', 'Mock interview reminders'],
            ['dailyReviewPrompt', 'Evening daily review prompt'],
            ['sound', 'Completion sound (short chime)'],
          ] as const).map(([key, label]) => (
            <div key={key} className="flex items-center justify-between">
              <span className="text-sm">{label}</span>
              <Switch checked={p.notificationPreferences[key]}
                onCheckedChange={(v) => updateProfile({
                  notificationPreferences: { ...p.notificationPreferences, [key]: v },
                })} />
            </div>
          ))}
          {p.notificationPreferences.dailyStudyReminder && (
            <div className="flex items-center justify-between rounded-lg border p-3">
              <span className="text-sm">Study reminder time</span>
              <TimePicker
                minutes={Number(p.notificationPreferences.dailyStudyReminderTime.split(':')[0]) * 60 +
                  Number(p.notificationPreferences.dailyStudyReminderTime.split(':')[1])}
                onChange={(m) => updateProfile({
                  notificationPreferences: {
                    ...p.notificationPreferences,
                    dailyStudyReminderTime: `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
                  },
                })}
              />
            </div>
          )}
          <div className="rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Browser notifications</p>
                <p className="text-xs text-muted-foreground">
                  {notifPermission === 'granted'
                    ? 'Permission granted — reminders also pop up outside the tab.'
                    : notifPermission === 'denied'
                      ? 'Blocked in this browser. Enable notifications in site settings and retry.'
                      : 'Opt in below — the browser asks for permission first.'}
                </p>
              </div>
              {notifPermission === 'granted' ? (
                <Switch checked={p.notificationPreferences.browserNotifications}
                  onCheckedChange={(v) => updateProfile({
                    notificationPreferences: { ...p.notificationPreferences, browserNotifications: v },
                  })} />
              ) : (
                <Button size="sm" onClick={enableBrowserNotifications}>
                  <BellRing className="h-4 w-4" /> Enable
                </Button>
              )}
            </div>
          </div>
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Honest limitation: reminders fire while PrepPilot is open in a tab. Delivering them when the
            tab is fully closed needs a background push service — not available in this offline-first app.
          </p>
        </div>
      </SectionCard>

      <SectionCard title="Share and archive progress">
        <p className="mb-4 text-sm text-muted-foreground">
          Download your study plan, upcoming schedule or completion log as CSV (opens in Excel/Sheets),
          or save a formatted progress report as PDF via your browser's print dialog.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => {
            downloadCSV('preppilot-study-plan.csv', studyPlanCSV(state));
            setMessage({ kind: 'success', text: 'Study plan downloaded as CSV.' });
          }}>
            <FileSpreadsheet className="h-4 w-4" /> Study plan (CSV)
          </Button>
          <Button variant="outline" onClick={() => {
            downloadCSV('preppilot-schedule-30days.csv', scheduleCSV(state, 30));
            setMessage({ kind: 'success', text: 'Next 30 days of your schedule downloaded as CSV.' });
          }}>
            <CalendarDays className="h-4 w-4" /> Schedule next 30 days (CSV)
          </Button>
          <Button variant="outline" onClick={() => {
            downloadCSV('preppilot-completion-28days.csv', insightsCSV(state, 28));
            setMessage({ kind: 'success', text: 'Completion log for the past 28 days downloaded as CSV.' });
          }}>
            <BarChart3 className="h-4 w-4" /> Completion log (CSV)
          </Button>
          <Button variant="outline" onClick={() => {
            const ok = printProgressReportPDF(state, 28);
            if (!ok) setMessage({ kind: 'error', text: 'The report window was blocked — allow pop-ups for this site and try again.' });
            else setMessage({ kind: 'success', text: 'Report opened — choose "Save as PDF" in the print dialog.' });
          }}>
            <FileText className="h-4 w-4" /> Progress report (PDF)
          </Button>
        </div>
      </SectionCard>

      <SectionCard title="Data management">
        <p className="mb-4 text-sm text-muted-foreground">
          All PrepPilot data lives in this browser&apos;s local storage on this device. It is not synced
          across devices or browsers — use export/import to move your data.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={download}>
            <Download className="h-4 w-4" /> Export all data (JSON)
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Import backup
          </Button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = '';
            }} />
          <Button variant="outline" onClick={() => resetDemo()}>
            <RotateCcw className="h-4 w-4" /> Restore demo data
          </Button>
          <Dialog open={clearOpen} onOpenChange={setClearOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="h-4 w-4" /> Clear all data
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader><DialogTitle>Clear all application data?</DialogTitle></DialogHeader>
              <p className="text-sm text-muted-foreground">
                This removes every topic, session, note, project record and interview from this browser.
                Consider exporting a backup first. Your profile and a fresh demo state will be restored.
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setClearOpen(false)}>Cancel</Button>
                <Button variant="destructive" onClick={() => { clearAll(); setClearOpen(false); setMessage({ kind: 'success', text: 'All data cleared and demo state restored.' }); }}>
                  Yes, clear everything
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </SectionCard>
    </div>
  );
}
