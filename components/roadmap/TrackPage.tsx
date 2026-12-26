'use client';

import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, ExternalLink, AlertTriangle, LayoutGrid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useStore } from '@/store/useStore';
import { TrackBadge, EmptyState } from '@/components/shared';
import { TRACK_GROUPS } from '@/data/seed';
import { MASTERY_ORDER } from '@/lib/analytics';
import type { Topic, TrackId, Priority, MasteryLevel } from '@/types';
import { cn } from '@/lib/utils';

export function TrackPage({ trackId }: { trackId: TrackId }) {
  const topics = useStore((s) => s.topics.filter((t) => t.trackId === trackId));
  const state = useStore();
  const [view, setView] = useState<'cards' | 'table'>('cards');
  const [groupFilter, setGroupFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);

  const groups = TRACK_GROUPS[trackId];
  const done = topics.filter(
    (t) => t.mastery === 'Intermediate' || t.mastery === 'Advanced' || t.mastery === 'Interview Ready'
  ).length;
  const percent = topics.length ? Math.round((done / topics.length) * 100) : 0;
  const weak = topics.filter((t) => t.weak);
  const avgConfidence = topics.length
    ? topics.reduce((s, t) => s + t.confidence, 0) / topics.length
    : 0;

  const filtered = groupFilter === 'all' ? topics : topics.filter((t) => t.groupName === groupFilter);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <TrackHeader trackId={trackId} percent={percent} done={done} total={topics.length}
        weakCount={weak.length} avgConfidence={avgConfidence}
        onAdd={() => setShowAdd(true)} view={view} setView={setView} />

      {weak.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 p-4">
          <AlertTriangle className="h-4 w-4 text-warning" />
          <span className="text-sm font-medium">Flagged as weak:</span>
          {weak.map((t) => <Badge key={t.id} variant="secondary">{t.title}</Badge>)}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5">
        {groups.map((g) => {
          const gTopics = topics.filter((t) => t.groupName === g.name);
          const gDone = gTopics.filter(
            (t) => t.mastery === 'Intermediate' || t.mastery === 'Advanced' || t.mastery === 'Interview Ready'
          ).length;
          return (
            <div key={g.key} className="rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                  {g.key}
                </span>
                <p className="truncate text-sm font-medium">{g.name}</p>
              </div>
              <Progress value={gTopics.length ? (gDone / gTopics.length) * 100 : 0} className="mt-3 h-1.5" />
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                {gDone}/{gTopics.length} topics ready
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <Select value={groupFilter} onValueChange={setGroupFilter}>
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All groups</SelectItem>
            {groups.map((g) => <SelectItem key={g.key} value={g.name}>{g.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No topics here yet"
          description="Add topics to build out this track's roadmap." />
      ) : view === 'cards' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((t) => <TopicCard key={t.id} topic={t} />)}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="p-3 font-medium">Topic</th>
                <th className="p-3 font-medium">Group</th>
                <th className="p-3 font-medium">Mastery</th>
                <th className="p-3 font-medium">Confidence</th>
                <th className="p-3 font-medium">Deadline</th>
                <th className="p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{t.title}{t.weak && <AlertTriangle className="ml-1.5 inline h-3.5 w-3.5 text-warning" />}</td>
                  <td className="p-3 text-muted-foreground">{t.groupName}</td>
                  <td className="p-3"><Badge variant="secondary">{t.mastery}</Badge></td>
                  <td className="p-3 tabular-nums">{t.confidence}/5</td>
                  <td className="p-3 text-muted-foreground">{t.deadline ?? '—'}</td>
                  <td className="p-3"><TopicActions topic={t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TopicDialog open={showAdd} onOpenChange={setShowAdd} trackId={trackId} />
    </div>
  );
}

function TrackHeader({
  trackId, percent, done, total, weakCount, avgConfidence, onAdd, view, setView,
}: {
  trackId: TrackId; percent: number; done: number; total: number;
  weakCount: number; avgConfidence: number;
  onAdd: () => void; view: 'cards' | 'table'; setView: (v: 'cards' | 'table') => void;
}) {
  const meta = { aiml: { name: 'AI/ML Engineer', desc: 'Machine learning, NLP, GenAI and deployment.' },
    python: { name: 'Python Developer / AI Automation Engineer', desc: 'Python engineering, APIs, databases and automation.' },
    fullstack: { name: 'Full-Stack Developer', desc: 'JavaScript, React, Next.js and deployment.' } }[trackId];
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex-1">
        <h1 className="text-2xl font-semibold tracking-tight">{meta.name}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{meta.desc}</p>
        <div className="mt-3 flex items-center gap-4">
          <div className="w-56">
            <Progress value={percent} className="h-2" />
          </div>
          <span className="text-sm text-muted-foreground tabular-nums">
            {done}/{total} topics · {percent}%
          </span>
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          {weakCount} flagged weak · avg self-reported confidence {avgConfidence.toFixed(1)}/5
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => setView('cards')} aria-label="Card view">
          <LayoutGrid className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" onClick={() => setView('table')} aria-label="Table view">
          <List className="h-4 w-4" />
        </Button>
        <Button onClick={onAdd}><Plus className="h-4 w-4" /> Add topic</Button>
      </div>
    </div>
  );
}

function TopicCard({ topic }: { topic: Topic }) {
  const updateTopic = useStore((s) => s.updateTopic);
  return (
    <div className={cn('rounded-xl border bg-card p-4 transition-shadow hover:shadow-md',
      topic.weak && 'border-warning/50')}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{topic.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{topic.groupName}</p>
        </div>
        <Badge variant={topic.mastery === 'Interview Ready' ? 'default' : 'secondary'} className="shrink-0 text-[10px]">
          {topic.mastery}
        </Badge>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Select value={topic.mastery} onValueChange={(v) => updateTopic(topic.id, { mastery: v as MasteryLevel })}>
          <SelectTrigger className="h-7 flex-1 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MASTERY_ORDER.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <PrioritySelect topic={topic} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Confidence {topic.confidence}/5</span>
        <TopicActions topic={topic} />
      </div>
    </div>
  );
}

function PrioritySelect({ topic }: { topic: Topic }) {
  const updateTopic = useStore((s) => s.updateTopic);
  return (
    <Select value={topic.priority} onValueChange={(v) => updateTopic(topic.id, { priority: v as Priority })}>
      <SelectTrigger className="h-7 w-24 text-xs"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="high">High</SelectItem>
        <SelectItem value="medium">Medium</SelectItem>
        <SelectItem value="low">Low</SelectItem>
      </SelectContent>
    </Select>
  );
}

function TopicActions({ topic }: { topic: Topic }) {
  const deleteTopic = useStore((s) => s.deleteTopic);
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-1">
      <TopicDialog topic={topic} open={open} onOpenChange={setOpen} trigger={
        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Edit ${topic.title}`}>
          <Pencil className="h-3 w-3" />
        </Button>
      } />
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteTopic(topic.id)}
        aria-label={`Delete ${topic.title}`}>
        <Trash2 className="h-3 w-3" />
      </Button>
    </div>
  );
}

function TopicDialog({
  topic, open, onOpenChange, trackId, trigger,
}: {
  topic?: Topic; open?: boolean; onOpenChange?: (o: boolean) => void;
  trackId?: TrackId; trigger?: React.ReactNode;
}) {
  const addTopic = useStore((s) => s.addTopic);
  const updateTopic = useStore((s) => s.updateTopic);
  const allTopics = useStore((s) => s.topics);
  const groups = trackId ? TRACK_GROUPS[trackId] : null;
  const [title, setTitle] = useState(topic?.title ?? '');
  const [tTrack, setTTrack] = useState<TrackId>(topic?.trackId ?? trackId ?? 'aiml');
  const [groupName, setGroupName] = useState(topic?.groupName ?? groups?.[0].name ?? 'Python for ML');
  const [objective, setObjective] = useState(topic?.objective ?? '');
  const [difficulty, setDifficulty] = useState(topic?.difficulty ?? 'Beginner');
  const [priority, setPriority] = useState<Priority>(topic?.priority ?? 'medium');
  const [deadline, setDeadline] = useState(topic?.deadline ?? '');
  const [confidence, setConfidence] = useState(String(topic?.confidence ?? 1));
  const [notes, setNotes] = useState(topic?.notes ?? '');
  const [prereq, setPrereq] = useState<string[]>(topic?.prerequisites ?? []);
  const [error, setError] = useState<string | null>(null);

  const trackGroups = TRACK_GROUPS[tTrack];

  const submit = () => {
    if (!title.trim()) { setError('Give the topic a title.'); return; }
    const payload = {
      title: title.trim(), trackId: tTrack, groupName,
      groupKey: trackGroups.find((g) => g.name === groupName)?.key ?? 'A',
      objective, difficulty, priority, deadline: deadline || null,
      confidence: Math.max(1, Math.min(5, parseInt(confidence, 10) || 1)),
      notes, prerequisites: prereq,
    };
    if (topic) updateTopic(topic.id, payload);
    else addTopic(payload);
    onOpenChange?.(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{topic ? 'Edit topic' : 'New topic'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="tp-title">Title</Label>
            <Input id="tp-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Random Forest" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tp-track">Track</Label>
              <Select value={tTrack} onValueChange={(v) => {
                setTTrack(v as TrackId);
                setGroupName(TRACK_GROUPS[v as TrackId][0].name);
              }}>
                <SelectTrigger id="tp-track"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="aiml">AI/ML Engineer</SelectItem>
                  <SelectItem value="python">Python / Automation</SelectItem>
                  <SelectItem value="fullstack">Full-Stack Developer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-group">Group</Label>
              <Select value={groupName} onValueChange={setGroupName}>
                <SelectTrigger id="tp-group"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {trackGroups.map((g) => <SelectItem key={g.key} value={g.name}>{g.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-diff">Difficulty</Label>
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Topic['difficulty'])}>
                <SelectTrigger id="tp-diff"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-pri">Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                <SelectTrigger id="tp-pri"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-dead">Deadline</Label>
              <Input id="tp-dead" type="date" value={deadline ?? ''} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-conf">Confidence (1–5)</Label>
              <Input id="tp-conf" type="number" min={1} max={5} value={confidence}
                onChange={(e) => setConfidence(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tp-obj">Learning objective</Label>
            <Input id="tp-obj" value={objective} onChange={(e) => setObjective(e.target.value)}
              placeholder="What should you be able to do after learning this?" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tp-notes">Notes</Label>
            <textarea id="tp-notes" className="min-h-[70px] w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {allTopics.length > 0 && (
            <div className="space-y-1.5">
              <Label>Prerequisites</Label>
              <div className="max-h-28 space-y-1 overflow-y-auto rounded-md border p-2">
                {allTopics.filter((t) => t.id !== topic?.id).slice(0, 40).map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={prereq.includes(t.id)}
                      onChange={(e) => setPrereq((prev) =>
                        e.target.checked ? [...prev, t.id] : prev.filter((p) => p !== t.id))} />
                    {t.title}
                  </label>
                ))}
              </div>
            </div>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>{topic ? 'Save changes' : 'Add topic'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { TopicDialog };
