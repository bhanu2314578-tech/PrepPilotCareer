'use client';

import { useMemo, useState } from 'react';
import { Plus, Trash2, Pencil, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip as ChartTooltip,
  CartesianGrid,
} from 'recharts';
import { useStore } from '@/store/useStore';
import { SectionCard, EmptyState, TRACK_META } from '@/components/shared';
import type { MockInterview, TrackId } from '@/types';
import { fmtDate, todayStr } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const CATEGORIES: MockInterview['category'][] = [
  'Python', 'DSA', 'Machine Learning', 'NLP and GenAI', 'Backend', 'Full-Stack',
  'Project Explanation', 'HR and Behavioural',
];
const QUALITIES: MockInterview['questions'][number]['quality'][] = ['Poor', 'Fair', 'Good', 'Excellent'];

function MockDialog({ mock, trigger }: { mock?: MockInterview; trigger: React.ReactNode }) {
  const addMock = useStore((s) => s.addMockInterview);
  const updateMock = useStore((s) => s.updateMockInterview);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: mock?.date ?? todayStr(),
    role: mock?.role ?? '',
    trackId: mock?.trackId ?? 'aiml' as TrackId,
    category: mock?.category ?? 'Python' as MockInterview['category'],
    overallScore: String(mock?.overallScore ?? 5),
    strengths: mock?.strengths ?? '',
    weaknesses: mock?.weaknesses ?? '',
    revisionTopics: (mock?.revisionTopics ?? []).join(', '),
    feedback: mock?.feedback ?? '',
    improvementTasks: (mock?.improvementTasks ?? []).join('\n'),
  });
  const [questionText, setQuestionText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const questions = mock?.questions ?? [];

  const submit = () => {
    const score = parseFloat(form.overallScore);
    if (!form.role.trim()) { setError('Target role is required.'); return; }
    if (!Number.isFinite(score) || score < 0 || score > 10) { setError('Score must be between 0 and 10.'); return; }
    const payload = {
      ...form,
      role: form.role.trim(),
      overallScore: Math.round(score * 10) / 10,
      revisionTopics: form.revisionTopics.split(',').map((t) => t.trim()).filter(Boolean),
      improvementTasks: form.improvementTasks.split('\n').map((t) => t.trim()).filter(Boolean),
    };
    if (mock) updateMock(mock.id, payload);
    else addMock(payload);
    setOpen(false);
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(null); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{mock ? 'Edit mock interview' : 'Record mock interview'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="mk-date">Date</Label>
              <Input id="mk-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-role">Target role</Label>
              <Input id="mk-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-track">Track</Label>
              <Select value={form.trackId} onValueChange={(v) => setForm({ ...form, trackId: v as TrackId })}>
                <SelectTrigger id="mk-track"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="aiml">AI/ML Engineer</SelectItem>
                  <SelectItem value="python">Python / Automation</SelectItem>
                  <SelectItem value="fullstack">Full-Stack Developer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-cat">Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as MockInterview['category'] })}>
                <SelectTrigger id="mk-cat"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-score">Overall score (0–10)</Label>
              <Input id="mk-score" type="number" min={0} max={10} step={0.5} value={form.overallScore}
                onChange={(e) => setForm({ ...form, overallScore: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mk-strengths">Strengths</Label>
            <Textarea id="mk-strengths" value={form.strengths}
              onChange={(e) => setForm({ ...form, strengths: e.target.value })} className="min-h-[50px]" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mk-weak">Weaknesses</Label>
            <Textarea id="mk-weak" value={form.weaknesses}
              onChange={(e) => setForm({ ...form, weaknesses: e.target.value })} className="min-h-[50px]" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mk-rev">Topics requiring revision (comma-separated)</Label>
            <Input id="mk-rev" value={form.revisionTopics}
              onChange={(e) => setForm({ ...form, revisionTopics: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mk-fb">Feedback</Label>
            <Textarea id="mk-fb" value={form.feedback}
              onChange={(e) => setForm({ ...form, feedback: e.target.value })} className="min-h-[60px]" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mk-tasks">Improvement tasks (one per line)</Label>
            <Textarea id="mk-tasks" value={form.improvementTasks}
              onChange={(e) => setForm({ ...form, improvementTasks: e.target.value })} className="min-h-[50px]" />
          </div>
          {mock && (
            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-medium">Questions asked</p>
              {questions.map((q, i) => (
                <div key={i} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate">{q.question}</span>
                  <Badge variant="secondary" className="text-[10px]">{q.quality}</Badge>
                </div>
              ))}
              <div className="flex items-end gap-2">
                <div className="flex-1 space-y-1">
                  <Input value={questionText} onChange={(e) => setQuestionText(e.target.value)} placeholder="Add a question…" />
                </div>
                <Button size="sm" onClick={() => {
                  if (!questionText.trim()) return;
                  updateMock(mock.id, {
                    questions: [...questions, { question: questionText.trim(), quality: 'Fair' }],
                  });
                  setQuestionText('');
                }}>Add</Button>
              </div>
            </div>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>{mock ? 'Save changes' : 'Record mock'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function MockInterviewsPage() {
  const mocks = useStore((s) => s.mockInterviews);
  const updateMock = useStore((s) => s.updateMockInterview);
  const deleteMock = useStore((s) => s.deleteMockInterview);

  const sorted = useMemo(() => [...mocks].sort((a, b) => a.date.localeCompare(b.date)), [mocks]);
  const avgScore = mocks.length ? mocks.reduce((s, m) => s + m.overallScore, 0) / mocks.length : 0;
  const last = sorted[sorted.length - 1];
  const prev = sorted[sorted.length - 2];

  const trackAvg = (['aiml', 'python', 'fullstack'] as const).map((t) => {
    const list = mocks.filter((m) => m.trackId === t);
    return {
      trackId: t,
      avg: list.length ? list.reduce((s, m) => s + m.overallScore, 0) / list.length : 0,
      count: list.length,
    };
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Mock Interviews</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Record practice interviews, scores and lessons. Watch the trend climb.
          </p>
        </div>
        <MockDialog trigger={<Button><Plus className="h-4 w-4" /> Record mock</Button>} />
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <SectionCard title="Mocks recorded">
          <p className="text-2xl font-semibold tabular-nums">{mocks.length}</p>
        </SectionCard>
        <SectionCard title="Average score">
          <p className="text-2xl font-semibold tabular-nums">{avgScore.toFixed(1)}/10</p>
        </SectionCard>
        <SectionCard title="Latest score">
          {last ? (
            <p className={cn('text-2xl font-semibold tabular-nums',
              prev && last.overallScore >= prev.overallScore ? 'text-success' : 'text-warning')}>
              {last.overallScore}/10
            </p>
          ) : <p className="text-sm text-muted-foreground">—</p>}
          {last && prev && (
            <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <TrendingUp className={cn('h-3 w-3', last.overallScore >= prev.overallScore && 'text-success')} />
              {last.overallScore >= prev.overallScore ? '+' : ''}
              {(last.overallScore - prev.overallScore).toFixed(1)} vs previous
            </p>
          )}
        </SectionCard>
        <SectionCard title="By track (avg)">
          <div className="space-y-1">
            {trackAvg.map((t) => (
              <div key={t.trackId} className="flex items-center justify-between text-xs">
                <span className="truncate" style={{ color: TRACK_META[t.trackId].color }}>
                  {TRACK_META[t.trackId].label}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {t.count ? `${t.avg.toFixed(1)}/10` : '—'}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {sorted.length > 0 && (
        <SectionCard title="Score trend">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={sorted.map((m) => ({ date: fmtDate(m.date), score: m.overallScore }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <YAxis domain={[0, 10]} fontSize={11} stroke="hsl(var(--muted-foreground))" />
              <ChartTooltip />
              <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </SectionCard>
      )}

      {sorted.length === 0 ? (
        <EmptyState title="No mocks recorded"
          description="Record your first practice interview to start tracking progress."
          action={<MockDialog trigger={<Button>Record mock</Button>} />} />
      ) : (
        <div className="space-y-3">
          {[...sorted].reverse().map((m) => (
            <div key={m.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{m.category}</p>
                    <Badge variant="secondary" className="text-[10px]">{m.role}</Badge>
                    <Badge
                      variant={m.overallScore >= 7 ? 'default' : m.overallScore >= 5 ? 'secondary' : 'destructive'}
                      className="text-[10px]"
                    >
                      {m.overallScore}/10
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{fmtDate(m.date)}</p>
                </div>
                <div className="flex gap-1.5">
                  <MockDialog mock={m} trigger={
                    <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Edit mock">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  } />
                  <Button variant="ghost" size="icon" className="h-8 w-8"
                    onClick={() => deleteMock(m.id)} aria-label="Delete mock">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              {m.questions.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {m.questions.map((q, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-2.5 py-1.5 text-sm">
                      <span className="min-w-0 truncate">{q.question}</span>
                      <Badge variant="outline" className="shrink-0 text-[10px]">{q.quality}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {m.strengths && <p><span className="font-medium text-success">Strengths:</span> {m.strengths}</p>}
                {m.weaknesses && <p><span className="font-medium text-destructive">Weaknesses:</span> {m.weaknesses}</p>}
              </div>
              {m.revisionTopics.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.revisionTopics.map((t, i) => (
                    <Badge key={i} variant="secondary" className="text-[10px]">Revise: {t}</Badge>
                  ))}
                </div>
              )}
              {m.feedback && <p className="mt-2 text-sm text-muted-foreground">{m.feedback}</p>}
              {m.improvementTasks.length > 0 && (
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
                  {m.improvementTasks.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
