'use client';

import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Pencil, ExternalLink } from 'lucide-react';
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
import { SectionCard, EmptyState } from '@/components/shared';
import type { CodingQuestion } from '@/types';
import { fmtDate } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const TRACKS: CodingQuestion['track'][] = ['Python', 'DSA', 'SQL', 'JavaScript', 'Machine Learning'];
const STATUSES: CodingQuestion['status'][] = ['To Do', 'Attempted', 'Solved', 'Needs Revision'];

function statusVariant(s: CodingQuestion['status']) {
  return s === 'Solved' ? 'default' : s === 'Needs Revision' ? 'destructive' : 'secondary';
}

function QuestionDialog({
  question, trigger,
}: { question?: CodingQuestion; trigger: React.ReactNode }) {
  const addQuestion = useStore((s) => s.addCodingQuestion);
  const updateQuestion = useStore((s) => s.updateCodingQuestion);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: question?.title ?? '',
    track: question?.track ?? 'Python' as CodingQuestion['track'],
    topic: question?.topic ?? '',
    difficulty: question?.difficulty ?? 'Easy' as CodingQuestion['difficulty'],
    url: question?.url ?? '',
    statement: question?.statement ?? '',
    status: question?.status ?? 'To Do' as CodingQuestion['status'],
    timeSpentMinutes: String(question?.timeSpentMinutes ?? 0),
    notes: question?.notes ?? '',
    mistakes: question?.mistakes ?? '',
    confidence: String(question?.confidence ?? 1),
  });
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!form.title.trim()) { setError('Give the problem a title.'); return; }
    if (form.url && !/^https?:\/\/.+/.test(form.url)) { setError('Resource URL must start with http.'); return; }
    const payload = {
      ...form,
      title: form.title.trim(),
      timeSpentMinutes: Math.max(0, parseInt(form.timeSpentMinutes, 10) || 0),
      confidence: Math.max(1, Math.min(5, parseInt(form.confidence, 10) || 1)),
      attemptedDate: form.status === 'To Do' ? null : new Date().toISOString().slice(0, 10),
    };
    if (question) updateQuestion(question.id, payload);
    else addQuestion(payload);
    setOpen(false);
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(null); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{question ? 'Edit question' : 'Add coding question'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cq-title">Problem title</Label>
            <Input id="cq-title" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cq-track">Track</Label>
              <Select value={form.track} onValueChange={(v) => setForm({ ...form, track: v as CodingQuestion['track'] })}>
                <SelectTrigger id="cq-track"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TRACKS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cq-topic">Topic</Label>
              <Input id="cq-topic" value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="e.g. Stacks" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cq-diff">Difficulty</Label>
              <Select value={form.difficulty}
                onValueChange={(v) => setForm({ ...form, difficulty: v as CodingQuestion['difficulty'] })}>
                <SelectTrigger id="cq-diff"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Easy">Easy</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cq-status">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as CodingQuestion['status'] })}>
                <SelectTrigger id="cq-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cq-time">Time spent (min)</Label>
              <Input id="cq-time" type="number" min={0} value={form.timeSpentMinutes}
                onChange={(e) => setForm({ ...form, timeSpentMinutes: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cq-conf">Confidence (1–5)</Label>
              <Input id="cq-conf" type="number" min={1} max={5} value={form.confidence}
                onChange={(e) => setForm({ ...form, confidence: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cq-url">Platform / resource URL</Label>
            <Input id="cq-url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cq-stmt">Problem statement</Label>
            <Textarea id="cq-stmt" value={form.statement}
              onChange={(e) => setForm({ ...form, statement: e.target.value })} className="min-h-[70px]" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cq-notes">Approach and solution notes</Label>
            <Textarea id="cq-notes" value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })} className="min-h-[60px]" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cq-mist">Mistakes encountered</Label>
            <Textarea id="cq-mist" value={form.mistakes}
              onChange={(e) => setForm({ ...form, mistakes: e.target.value })} className="min-h-[50px]" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>{question ? 'Save changes' : 'Add question'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CodingPracticePage() {
  const questions = useStore((s) => s.codingQuestions);
  const updateQuestion = useStore((s) => s.updateCodingQuestion);
  const deleteQuestion = useStore((s) => s.deleteCodingQuestion);
  const [search, setSearch] = useState('');
  const [trackFilter, setTrackFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => questions.filter((q) => {
    if (trackFilter !== 'all' && q.track !== trackFilter) return false;
    if (statusFilter !== 'all' && q.status !== statusFilter) return false;
    if (search && !`${q.title} ${q.topic}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [questions, search, trackFilter, statusFilter]);

  const solved = questions.filter((q) => q.status === 'Solved').length;
  const attempted = questions.filter((q) => q.status !== 'To Do').length;
  const successRate = questions.length ? Math.round((solved / questions.length) * 100) : 0;

  const weakTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of questions) {
      if (q.status === 'Needs Revision' || (q.status !== 'Solved' && q.confidence <= 2)) {
        const key = q.topic || q.track;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6) as [string, number][];
  }, [questions]);

  const streakWeeks = new Set(
    questions.filter((q) => q.attemptedDate).map((q) => q.attemptedDate!.slice(0, 7))
  ).size;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Coding Practice</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track problems across Python, DSA, SQL, JavaScript and ML implementation.
          </p>
        </div>
        <QuestionDialog trigger={<Button><Plus className="h-4 w-4" /> Add question</Button>} />
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <SectionCard title="Attempted">
          <p className="text-2xl font-semibold tabular-nums">{attempted}</p>
          <p className="text-xs text-muted-foreground">of {questions.length} questions</p>
        </SectionCard>
        <SectionCard title="Solved">
          <p className="text-2xl font-semibold tabular-nums">{solved}</p>
          <Progress value={successRate} className="mt-2 h-1.5" />
        </SectionCard>
        <SectionCard title="Success rate">
          <p className="text-2xl font-semibold tabular-nums">{successRate}%</p>
        </SectionCard>
        <SectionCard title="Active months">
          <p className="text-2xl font-semibold tabular-nums">{streakWeeks}</p>
          <p className="text-xs text-muted-foreground">months with attempts</p>
        </SectionCard>
      </div>

      {weakTopics.length > 0 && (
        <SectionCard title="Weak topics">
          <div className="flex flex-wrap gap-2">
            {weakTopics.map(([topic, count]) => (
              <Badge key={topic} variant="secondary" className="text-xs">
                {topic} · {count} need{count > 1 ? '' : 's'} work
              </Badge>
            ))}
          </div>
        </SectionCard>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search problems…" className="pl-8" />
        </div>
        <Select value={trackFilter} onValueChange={setTrackFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tracks</SelectItem>
            {TRACKS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No questions found" description="Adjust filters or add your first coding question." />
      ) : (
        <div className="space-y-2">
          {filtered.map((q) => (
            <div key={q.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn('text-sm font-semibold', q.status === 'Solved' && 'text-muted-foreground')}>{q.title}</p>
                    <Badge variant="outline" className="text-[10px]">{q.track}</Badge>
                    <Badge variant={statusVariant(q.status)} className="text-[10px]">{q.status}</Badge>
                    <Badge variant="secondary" className="text-[10px]">{q.difficulty}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {q.topic && <span>{q.topic} · </span>}
                    {q.attemptedDate && <span>Attempted {fmtDate(q.attemptedDate)} · </span>}
                    {q.timeSpentMinutes > 0 && <span>{q.timeSpentMinutes}m · </span>}
                    <span>Confidence {q.confidence}/5</span>
                  </p>
                  {q.mistakes && <p className="mt-1 text-xs text-warning">Mistakes: {q.mistakes}</p>}
                </div>
                <div className="flex items-center gap-1.5">
                  <Select value={q.status}
                    onValueChange={(v) => updateQuestion(q.id, {
                      status: v as CodingQuestion['status'],
                      attemptedDate: v === 'To Do' ? null : q.attemptedDate ?? new Date().toISOString().slice(0, 10),
                    })}>
                    <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {q.url && (
                    <a href={q.url} target="_blank" rel="noopener noreferrer">
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Open problem">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </a>
                  )}
                  <QuestionDialog question={q} trigger={
                    <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Edit question">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  } />
                  <Button variant="ghost" size="icon" className="h-8 w-8"
                    onClick={() => deleteQuestion(q.id)} aria-label="Delete question">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
