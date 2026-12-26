'use client';

import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, ExternalLink, AlertTriangle, Flag, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useStore } from '@/store/useStore';
import { TrackBadge, EmptyState } from '@/components/shared';
import { TopicDialog } from '@/components/roadmap/TrackPage';
import { MASTERY_ORDER, topicReady, fmtDate, addDays, todayStr } from '@/lib/analytics';
import type { Topic, MasteryLevel } from '@/types';
import { cn } from '@/lib/utils';

export default function LearningCentrePage() {
  const topics = useStore((s) => s.topics);
  const updateTopic = useStore((s) => s.updateTopic);
  const [search, setSearch] = useState('');
  const [trackFilter, setTrackFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const filtered = useMemo(() => {
    return topics.filter((t) => {
      if (trackFilter !== 'all' && t.trackId !== trackFilter) return false;
      if (search && !`${t.title} ${t.groupName} ${t.notes}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [topics, search, trackFilter]);

  const selected = topics.find((t) => t.id === selectedId) ?? null;
  const weakTopics = topics.filter((t) => t.weak);

  if (selected) {
    return <TopicWorkspace topic={selected} onBack={() => setSelectedId(null)} />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Learning Centre</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Beginner-first workspace: learn, practise, self-assess and revise every topic.
          </p>
        </div>
        <Button onClick={() => setShowAdd(true)}><Plus className="h-4 w-4" /> Add topic</Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics and notes…" className="pl-8" />
        </div>
        <Select value={trackFilter} onValueChange={setTrackFilter}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tracks</SelectItem>
            <SelectItem value="aiml">AI/ML Engineer</SelectItem>
            <SelectItem value="python">Python / Automation</SelectItem>
            <SelectItem value="fullstack">Full-Stack Developer</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {weakTopics.length > 0 && (
        <Section title={`Weak topics (${weakTopics.length})`}>
          <div className="flex flex-wrap gap-2">
            {weakTopics.map((t) => (
              <button key={t.id} onClick={() => setSelectedId(t.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-xs font-medium">
                <AlertTriangle className="h-3 w-3 text-warning" />
                {t.title}
              </button>
            ))}
          </div>
        </Section>
      )}

      {filtered.length === 0 ? (
        <EmptyState title="No topics match" description="Adjust your search or filters, or add a new topic." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((t) => (
            <button key={t.id} onClick={() => setSelectedId(t.id)}
              className="rounded-xl border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{t.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t.groupName}</p>
                </div>
                {t.weak && <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />}
              </div>
              <Progress value={topicReady(t)} className="mt-3 h-1.5" />
              <div className="mt-2 flex items-center justify-between">
                <Badge variant="secondary" className="text-[10px]">{t.mastery}</Badge>
                <span className="text-xs text-muted-foreground tabular-nums">{topicReady(t)}%</span>
              </div>
            </button>
          ))}
        </div>
      )}

      <TopicDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{title}</h2>
      {children}
    </div>
  );
}

function TopicWorkspace({ topic, onBack }: { topic: Topic; onBack: () => void }) {
  const updateTopic = useStore((s) => s.updateTopic);
  const toggleChecklist = useStore((s) => s.toggleTopicChecklist);
  const addResource = useStore((s) => s.addTopicResource);
  const deleteResource = useStore((s) => s.deleteTopicResource);
  const addIQ = useStore((s) => s.addTopicInterviewQuestion);
  const updateIQAnswer = useStore((s) => s.updateTopicInterviewAnswer);
  const deleteIQ = useStore((s) => s.deleteTopicInterviewQuestion);
  const recordRevision = useStore((s) => s.recordRevision);
  const toggleWeak = useStore((s) => s.toggleTopicWeak);
  const setAssessment = useStore((s) => s.setTopicAssessment);

  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [resourceError, setResourceError] = useState<string | null>(null);

  const checkedCount = topic.checklistDone.filter(Boolean).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button onClick={onBack} className="text-sm text-primary hover:underline">← Learning Centre</button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{topic.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <TrackBadge trackId={topic.trackId} />
            <span>{topic.groupName}</span>
            <span>·</span>
            <span>{topic.difficulty}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant={topic.weak ? 'default' : 'outline'} size="sm" onClick={() => toggleWeak(topic.id)}>
            <Flag className="h-3.5 w-3.5" /> {topic.weak ? 'Flagged weak' : 'Flag as weak'}
          </Button>
          <TopicDialog topic={topic} trigger={<Button size="sm">Edit</Button>} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 md:col-span-2">
          <p className="text-sm font-medium">Learning objective</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {topic.objective || 'Set an objective in Edit to guide your study.'}
          </p>
          {topic.prerequisites.length > 0 && (
            <>
              <p className="mt-3 text-sm font-medium">Prerequisites</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {topic.prerequisites.map((pid) => {
                  const t = useStore.getState().topics.find((x) => x.id === pid);
                  return t ? <Badge key={pid} variant="secondary">{t.title}</Badge> : null;
                })}
              </div>
            </>
          )}
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Self-reported confidence</p>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => updateTopic(topic.id, { confidence: n })}
                className={cn('h-8 flex-1 rounded-md border text-sm font-medium transition-colors',
                  topic.confidence >= n ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground')}>
                {n}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Mastery: <Badge variant="secondary">{topic.mastery}</Badge></p>
          <div className="mt-3 space-y-1.5">
            <Label htmlFor="assess">Record assessment result (0–100)</Label>
            <Input id="assess" type="number" min={0} max={100}
              value={topic.assessmentScore ?? ''}
              placeholder="Not assessed yet"
              onChange={(e) => {
                const v = e.target.value === '' ? null : Math.max(0, Math.min(100, parseInt(e.target.value, 10)));
                updateTopic(topic.id, { assessmentScore: v });
              }} />
            <p className="text-xs text-muted-foreground">
              Assessment results never auto-upgrade mastery — set mastery explicitly.
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="checklist">
        <TabsList>
          <TabsTrigger value="checklist">Session checklist</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="questions">Interview questions</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="revision">Revision</TabsTrigger>
        </TabsList>

        <TabsContent value="checklist" className="space-y-3">
          <Progress value={(checkedCount / topic.checklist.length) * 100} className="h-2" />
          <p className="text-xs text-muted-foreground">{checkedCount}/{topic.checklist.length} steps done</p>
          <div className="space-y-1.5 rounded-xl border bg-card p-4">
            {topic.checklist.map((step, i) => (
              <label key={i} className="flex items-center gap-2.5 text-sm">
                <Checkbox checked={topic.checklistDone[i]}
                  onCheckedChange={() => toggleChecklist(topic.id, i)} />
                <span className={cn(topic.checklistDone[i] && 'text-muted-foreground line-through')}>{step}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="mastery">Mastery level</Label>
              <Select value={topic.mastery} onValueChange={(v) => updateTopic(topic.id, { mastery: v as MasteryLevel })}>
                <SelectTrigger id="mastery" className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MASTERY_ORDER.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="resources" className="space-y-3">
          <div className="space-y-2">
            {topic.resources.length === 0 && (
              <p className="text-sm text-muted-foreground">No resource links saved yet.</p>
            )}
            {topic.resources.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border p-3">
                <a href={r.url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
                  <ExternalLink className="h-3.5 w-3.5" /> {r.title}
                </a>
                <Button variant="ghost" size="icon" className="h-7 w-7"
                  onClick={() => deleteResource(topic.id, r.id)} aria-label="Remove resource">
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="res-title">Title</Label>
              <Input id="res-title" value={resourceTitle} onChange={(e) => setResourceTitle(e.target.value)} className="w-48" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="res-url">URL</Label>
              <Input id="res-url" value={resourceUrl} onChange={(e) => setResourceUrl(e.target.value)} className="w-64"
                placeholder="https://…" />
            </div>
            <Button size="sm" onClick={() => {
              if (!resourceTitle.trim() || !/^https?:\/\/.+/.test(resourceUrl)) {
                setResourceError('Enter a title and a valid URL (starting with http).');
                return;
              }
              addResource(topic.id, resourceTitle.trim(), resourceUrl.trim());
              setResourceTitle(''); setResourceUrl(''); setResourceError(null);
            }}><Plus className="h-3.5 w-3.5" /> Add</Button>
          </div>
          {resourceError && <p className="text-sm text-destructive">{resourceError}</p>}
        </TabsContent>

        <TabsContent value="questions" className="space-y-3">
          {topic.interviewQuestions.length === 0 && (
            <p className="text-sm text-muted-foreground">No interview questions yet — add ones you expect.</p>
          )}
          {topic.interviewQuestions.map((q, i) => (
            <div key={i} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium">{q.question}</p>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => deleteIQ(topic.id, i)}
                  aria-label="Delete question"><Trash2 className="h-3 w-3" /></Button>
              </div>
              <Textarea value={q.answer} onChange={(e) => updateIQAnswer(topic.id, i, e.target.value)}
                placeholder="Draft your answer…" className="min-h-[60px]" />
            </div>
          ))}
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="new-iq">New question</Label>
              <Input id="new-iq" value={newQuestion} onChange={(e) => setNewQuestion(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => {
              if (newQuestion.trim()) { addIQ(topic.id, newQuestion.trim()); setNewQuestion(''); }
            }}><Plus className="h-3.5 w-3.5" /> Add</Button>
          </div>
        </TabsContent>

        <TabsContent value="notes">
          <Textarea value={topic.notes} onChange={(e) => updateTopic(topic.id, { notes: e.target.value })}
            placeholder="Your working notes for this topic — explanations, mistakes, code snippets…"
            className="min-h-[220px]" />
        </TabsContent>

        <TabsContent value="revision" className="space-y-3">
          <Button size="sm" onClick={() => {
            recordRevision(topic.id, `Revised on ${fmtDate(todayStr())}`);
            updateTopic(topic.id, { nextRevisionDate: addDays(todayStr(), 7) });
          }}><ClipboardList className="h-3.5 w-3.5" /> Log a revision today</Button>
          {topic.revisionHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">No revisions logged yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {topic.revisionHistory.map((r) => (
                <li key={r.id} className="rounded-lg border p-3 text-sm">
                  <span className="font-medium">{fmtDate(r.date)}</span> — {r.note}
                </li>
              ))}
            </ul>
          )}
          {topic.nextRevisionDate && (
            <p className="text-sm text-muted-foreground">Next revision scheduled: {fmtDate(topic.nextRevisionDate)}</p>
          )}
        </TabsContent>
      </Tabs>

      <div className="rounded-xl border p-4">
        <p className="text-sm font-medium">Understanding check</p>
        <p className="mt-1 text-xs text-muted-foreground">
          After this session, record how well you understood the topic. Be honest — the readiness score depends on it.
        </p>
        <div className="mt-3 flex gap-2">
          {[['Not confident', 1], ['Somewhat', 2], ['Okay', 3], ['Good', 4], ['Strong', 5]].map(([label, n]) => (
            <Button key={n as number} size="sm" variant={topic.confidence === n ? 'default' : 'outline'}
              onClick={() => updateTopic(topic.id, { confidence: n as number })}>
              {label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
