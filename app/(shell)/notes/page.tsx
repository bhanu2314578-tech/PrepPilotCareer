'use client';

import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Pencil, Pin, AlertTriangle, ExternalLink, CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { useStore } from '@/store/useStore';
import { SectionCard, EmptyState } from '@/components/shared';
import type { Note } from '@/types';
import { fmtDate, todayStr, addDays } from '@/lib/analytics';
import { cn } from '@/lib/utils';

function NoteDialog({ note, trigger }: { note?: Note; trigger: React.ReactNode }) {
  const addNote = useStore((s) => s.addNote);
  const updateNote = useStore((s) => s.updateNote);
  const topics = useStore((s) => s.topics);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: note?.title ?? '',
    category: note?.category ?? 'General',
    tags: (note?.tags ?? []).join(', '),
    content: note?.content ?? '',
    topicId: note?.topicId ?? 'none',
  });
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!form.title.trim()) { setError('Give the note a title.'); return; }
    const payload = {
      title: form.title.trim(),
      category: form.category.trim() || 'General',
      tags: form.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      content: form.content,
      topicId: form.topicId === 'none' ? null : form.topicId,
    };
    if (note) updateNote(note.id, payload);
    else addNote(payload);
    setOpen(false);
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(null); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{note ? 'Edit note' : 'New note'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="n-title">Title</Label>
            <Input id="n-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="n-cat">Category</Label>
              <Input id="n-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="n-tags">Tags (comma-separated)</Label>
              <Input id="n-tags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="python, oop" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="n-topic">Associated topic (optional)</Label>
            <select id="n-topic" value={form.topicId ?? 'none'}
              onChange={(e) => setForm({ ...form, topicId: e.target.value })}
              className="w-full rounded-md border bg-transparent px-3 py-2 text-sm">
              <option value="none">None</option>
              {topics.slice(0, 100).map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="n-content">Content</Label>
            <Textarea id="n-content" value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })} className="min-h-[120px]" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>{note ? 'Save changes' : 'Create note'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RevisionDialog() {
  const addRevisionItem = useStore((s) => s.addRevisionItem);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ topicTitle: '', reason: '', nextDate: todayStr() });
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setError(null); }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><Plus className="h-4 w-4" /> Add revision</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Schedule revision</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rv-topic">Topic to revise</Label>
            <Input id="rv-topic" value={form.topicTitle}
              onChange={(e) => setForm({ ...form, topicTitle: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rv-reason">Reason</Label>
            <Input id="rv-reason" value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="e.g. Forgot the pattern in mock interview" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rv-date">Next revision date</Label>
            <Input id="rv-date" type="date" value={form.nextDate}
              onChange={(e) => setForm({ ...form, nextDate: e.target.value })} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={() => {
            if (!form.topicTitle.trim()) { setError('Topic is required.'); return; }
            addRevisionItem({
              topicTitle: form.topicTitle.trim(),
              reason: form.reason.trim(),
              nextRevisionDate: form.nextDate,
            });
            setOpen(false);
            setError(null);
          }}>Schedule</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function NotesPage() {
  const notes = useStore((s) => s.notes);
  const revisionItems = useStore((s) => s.revisionItems);
  const updateNote = useStore((s) => s.updateNote);
  const deleteNote = useStore((s) => s.deleteNote);
  const toggleRevisionDone = useStore((s) => s.toggleRevisionDone);
  const deleteRevisionItem = useStore((s) => s.deleteRevisionItem);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const categories = useMemo(() => Array.from(new Set(notes.map((n) => n.category))), [notes]);

  const filtered = useMemo(() => notes.filter((n) => {
    if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
    if (search && !`${n.title} ${n.content} ${n.tags.join(' ')}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [notes, search, categoryFilter]);

  const sortedNotes = [...filtered].sort((a, b) =>
    Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));

  const dueToday = revisionItems.filter((r) => !r.done && r.nextRevisionDate <= todayStr());
  const upcomingRev = revisionItems.filter((r) => !r.done && r.nextRevisionDate > todayStr())
    .sort((a, b) => a.nextRevisionDate.localeCompare(b.nextRevisionDate));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Notes &amp; Revision Centre</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Your searchable technical knowledge base and revision queue.
          </p>
        </div>
        <NoteDialog trigger={<Button><Plus className="h-4 w-4" /> New note</Button>} />
      </div>

      <SectionCard title={`Today's revision (${dueToday.length} due)`}
        action={<RevisionDialog />}>
        {dueToday.length === 0 && upcomingRev.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No revisions scheduled. Schedule topics that felt shaky in mocks or practice.
          </p>
        ) : (
          <div className="space-y-2">
            {dueToday.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3">
                <div>
                  <p className="text-sm font-medium">{r.topicTitle}</p>
                  <p className="text-xs text-muted-foreground">{r.reason || 'Scheduled revision'} · due today</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={() => toggleRevisionDone(r.id)}>Mark revised</Button>
                  <Button size="sm" variant="outline" onClick={() =>
                    useStore.getState().updateRevisionItem(r.id, { nextRevisionDate: addDays(todayStr(), 1) })}>
                    Push to tomorrow
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => deleteRevisionItem(r.id)} aria-label="Delete">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
            {upcomingRev.slice(0, 4).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{r.topicTitle}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.reason || 'Scheduled revision'} · next {fmtDate(r.nextRevisionDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">{r.mastery}</Badge>
                  <Button size="sm" variant="ghost" onClick={() => deleteRevisionItem(r.id)} aria-label="Delete">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notes and tags…" className="pl-8" />
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-md border bg-transparent px-3 py-2 text-sm" aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {sortedNotes.length === 0 ? (
        <EmptyState title="No notes found" description="Create your first note or adjust the filters." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sortedNotes.map((n) => (
            <div key={n.id} className={cn('rounded-xl border bg-card p-4',
              n.weak && 'border-warning/50')}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{n.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="text-[10px]">{n.category}</Badge>
                    {n.tags.map((t) => (
                      <span key={t} className="text-[10px] text-muted-foreground">#{t}</span>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 gap-0.5">
                  <Button variant="ghost" size="icon" className="h-7 w-7"
                    onClick={() => updateNote(n.id, { pinned: !n.pinned })}
                    aria-label={n.pinned ? 'Unpin note' : 'Pin note'}>
                    <Pin className={cn('h-3.5 w-3.5', n.pinned && 'fill-current text-primary')} />
                  </Button>
                  <NoteDialog note={n} trigger={
                    <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Edit note">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  } />
                  <Button variant="ghost" size="icon" className="h-7 w-7"
                    onClick={() => deleteNote(n.id)} aria-label="Delete note">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground line-clamp-4">{n.content}</p>
              <div className="mt-3 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Checkbox checked={n.weak} onCheckedChange={() => updateNote(n.id, { weak: !n.weak })}
                    className="h-3.5 w-3.5" />
                  <AlertTriangle className="h-3 w-3 text-warning" /> Weak concept
                </label>
                <span className="text-[10px] text-muted-foreground">Updated {fmtDate(n.updatedAt.slice(0, 10))}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
