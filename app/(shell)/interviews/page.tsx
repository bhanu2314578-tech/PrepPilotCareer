'use client';

import { useMemo, useState } from 'react';
import { Plus, Trash2, Pencil, CalendarClock, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useStore } from '@/store/useStore';
import { SectionCard, EmptyState, TrackBadge } from '@/components/shared';
import type { Interview, TrackId } from '@/types';
import { daysBetween, fmtDate, todayStr } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const ROUNDS: Interview['round'][] = [
  'Resume Screening', 'Technical Round', 'Coding Round', 'Machine Learning / AI Round',
  'Project Discussion', 'Managerial Round', 'HR Round',
];
const PREP_STATUSES: Interview['prepStatus'][] = ['Not Prepared', 'Preparing', 'Ready'];

function InterviewDialog({ interview, trigger }: { interview?: Interview; trigger: React.ReactNode }) {
  const addInterview = useStore((s) => s.addInterview);
  const updateInterview = useStore((s) => s.updateInterview);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    company: interview?.company ?? '',
    jobTitle: interview?.jobTitle ?? '',
    trackId: interview?.trackId ?? 'aiml' as TrackId,
    jdUrl: interview?.jdUrl ?? '',
    date: interview?.date ?? todayStr(),
    time: interview?.time ?? '10:00',
    round: interview?.round ?? 'Technical Round' as Interview['round'],
    type: interview?.type ?? 'Online' as Interview['type'],
    prepStatus: interview?.prepStatus ?? 'Not Prepared' as Interview['prepStatus'],
    prepCompletion: String(interview?.prepCompletion ?? 0),
    topicsToRevise: (interview?.topicsToRevise ?? []).join(', '),
    notes: interview?.notes ?? '',
  });
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!form.company.trim()) { setError('Company name is required.'); return; }
    if (!form.jobTitle.trim()) { setError('Job title is required.'); return; }
    if (form.jdUrl && !/^https?:\/\/.+/.test(form.jdUrl)) { setError('JD link must start with http.'); return; }
    const payload = {
      ...form,
      company: form.company.trim(),
      jobTitle: form.jobTitle.trim(),
      prepCompletion: Math.max(0, Math.min(100, parseInt(form.prepCompletion, 10) || 0)),
      topicsToRevise: form.topicsToRevise.split(',').map((t) => t.trim()).filter(Boolean),
    };
    if (interview) updateInterview(interview.id, payload);
    else addInterview(payload);
    setOpen(false);
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(null); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{interview ? 'Edit interview' : 'New interview'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="iv-company">Company</Label>
              <Input id="iv-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="iv-title">Job title</Label>
              <Input id="iv-title" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="iv-track">Career track</Label>
              <Select value={form.trackId} onValueChange={(v) => setForm({ ...form, trackId: v as TrackId })}>
                <SelectTrigger id="iv-track"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="aiml">AI/ML Engineer</SelectItem>
                  <SelectItem value="python">Python / Automation</SelectItem>
                  <SelectItem value="fullstack">Full-Stack Developer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="iv-round">Round</Label>
              <Select value={form.round} onValueChange={(v) => setForm({ ...form, round: v as Interview['round'] })}>
                <SelectTrigger id="iv-round"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROUNDS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="iv-date">Date</Label>
              <Input id="iv-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="iv-time">Time</Label>
              <Input id="iv-time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="iv-type">Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as Interview['type'] })}>
                <SelectTrigger id="iv-type"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Online">Online</SelectItem>
                  <SelectItem value="Onsite">Onsite</SelectItem>
                  <SelectItem value="Phone">Phone</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="iv-prep">Preparation status</Label>
              <Select value={form.prepStatus} onValueChange={(v) => setForm({ ...form, prepStatus: v as Interview['prepStatus'] })}>
                <SelectTrigger id="iv-prep"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PREP_STATUSES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="iv-jd">Job description URL</Label>
            <Input id="iv-jd" value={form.jdUrl} onChange={(e) => setForm({ ...form, jdUrl: e.target.value })}
              placeholder="https://…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="iv-topics">Topics to revise (comma-separated)</Label>
            <Input id="iv-topics" value={form.topicsToRevise}
              onChange={(e) => setForm({ ...form, topicsToRevise: e.target.value })}
              placeholder="Regression, RAG, SQL joins" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="iv-prepcomp">Preparation completion (0–100)</Label>
            <Input id="iv-prepcomp" type="number" min={0} max={100} value={form.prepCompletion}
              onChange={(e) => setForm({ ...form, prepCompletion: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="iv-notes">Notes</Label>
            <Textarea id="iv-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="min-h-[60px]" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>{interview ? 'Save changes' : 'Add interview'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function InterviewsPage() {
  const interviews = useStore((s) => s.interviews);
  const updateInterview = useStore((s) => s.updateInterview);
  const deleteInterview = useStore((s) => s.deleteInterview);
  const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');

  const sorted = useMemo(() => [...interviews].sort((a, b) => a.date.localeCompare(b.date)), [interviews]);
  const upcoming = sorted.filter((i) => daysBetween(todayStr(), i.date) >= 0);
  const past = sorted.filter((i) => daysBetween(todayStr(), i.date) < 0);
  const list = filter === 'upcoming' ? upcoming : [...past].reverse();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Interview Tracker</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track every upcoming interview, its preparation status and revision topics.
          </p>
        </div>
        <InterviewDialog trigger={<Button><Plus className="h-4 w-4" /> Add interview</Button>} />
      </div>

      <div className="flex gap-2">
        {(['upcoming', 'past'] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'}
            onClick={() => setFilter(f)}>
            {f === 'upcoming' ? `Upcoming (${upcoming.length})` : `Past (${past.length})`}
          </Button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState title={filter === 'upcoming' ? 'No upcoming interviews' : 'No past interviews'}
          description={filter === 'upcoming'
            ? 'When you schedule an interview, add it here to focus your preparation.'
            : 'Past interviews will appear here for reference.'} />
      ) : (
        <div className="space-y-4">
          {list.map((iv) => {
            const days = daysBetween(todayStr(), iv.date);
            return (
              <div key={iv.id} className="rounded-xl border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">{iv.company}</h2>
                      <Badge variant={iv.prepStatus === 'Ready' ? 'default' : 'secondary'}
                        className="text-[10px]">{iv.prepStatus}</Badge>
                      <Badge variant="outline" className="text-[10px]">{iv.round}</Badge>
                      <Badge variant="outline" className="text-[10px]">{iv.type}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{iv.jobTitle}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <TrackBadge trackId={iv.trackId} />
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3 w-3" />
                        {fmtDate(iv.date)} at {iv.time}
                      </span>
                      {filter === 'upcoming' && (
                        <Badge variant={days <= 7 ? 'destructive' : 'secondary'} className="text-[10px]">
                          {days === 0 ? 'Today' : `in ${days} day${days > 1 ? 's' : ''}`}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {iv.jdUrl && (
                      <a href={iv.jdUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Open job description">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    )}
                    <InterviewDialog interview={iv} trigger={
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Edit interview">
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    } />
                    <Button variant="ghost" size="icon" className="h-8 w-8"
                      onClick={() => deleteInterview(iv.id)} aria-label="Delete interview">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Preparation completion</span>
                    <span className="text-muted-foreground tabular-nums">{iv.prepCompletion}%</span>
                  </div>
                  <Progress value={iv.prepCompletion} className="mt-1.5 h-2" />
                  <div className="mt-2 flex gap-1.5">
                    {PREP_STATUSES.map((p) => (
                      <Button key={p} size="sm" variant={iv.prepStatus === p ? 'default' : 'outline'}
                        className="h-7 text-[11px]"
                        onClick={() => updateInterview(iv.id, {
                          prepStatus: p,
                          prepCompletion: p === 'Ready' ? 100 : p === 'Preparing' ? Math.max(iv.prepCompletion, 50) : iv.prepCompletion,
                        })}>
                        {p}
                      </Button>
                    ))}
                  </div>
                </div>

                {iv.topicsToRevise.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-medium">Topics to revise</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {iv.topicsToRevise.map((t, i2) => (
                        <Badge key={i2} variant="secondary" className="text-[10px]">{t}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`notes-${iv.id}`}>Interview notes</Label>
                    <Textarea id={`notes-${iv.id}`} value={iv.notes}
                      onChange={(e) => updateInterview(iv.id, { notes: e.target.value })}
                      placeholder="Research, questions to ask, logistics…" className="min-h-[50px] text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`fb-${iv.id}`}>Post-interview feedback</Label>
                    <Textarea id={`fb-${iv.id}`} value={iv.postInterviewFeedback}
                      onChange={(e) => updateInterview(iv.id, { postInterviewFeedback: e.target.value })}
                      placeholder="How did it go? What was asked?" className="min-h-[50px] text-sm" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
