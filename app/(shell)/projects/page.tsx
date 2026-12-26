'use client';

import { useState } from 'react';
import { ChevronLeft, ExternalLink, ShieldCheck, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { useStore } from '@/store/useStore';
import { SectionCard, EmptyState } from '@/components/shared';
import type { Project } from '@/types';
import { cn } from '@/lib/utils';

const CLAIM_STATUSES: Project['claims'][number]['status'][] = [
  'Unverified', 'Evidence Collected', 'Calculation Checked', 'Ready to Explain',
];

const WORKSPACE_FIELDS: { key: keyof Project['workspace']; label: string; hint: string }[] = [
  { key: 'problem', label: 'Problem being solved', hint: 'What pain did this project address?' },
  { key: 'why', label: 'Why the project was developed', hint: 'Motivation and context.' },
  { key: 'stack', label: 'Technology stack', hint: 'List the technologies actually used — only what is documented.' },
  { key: 'architecture', label: 'Architecture', hint: 'High-level components and how they connect.' },
  { key: 'dataFlow', label: 'Data flow', hint: 'From input to output, step by step.' },
  { key: 'responsibilities', label: 'Personal responsibilities', hint: 'Only what you personally did — never invent.' },
  { key: 'challenges', label: 'Technical challenges', hint: 'Hard problems and how you approached them.' },
  { key: 'decisions', label: 'Design decisions', hint: 'Choices made and their trade-offs.' },
  { key: 'testing', label: 'Testing and evaluation', hint: 'How the system was validated — document real methods only.' },
  { key: 'limitations', label: 'Limitations', hint: 'Honest constraints of the current implementation.' },
  { key: 'future', label: 'Future improvements', hint: 'What you would do next.' },
];

export default function ProjectsPage() {
  const projects = useStore((s) => s.projects);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = projects.find((p) => p.id === selectedId) ?? null;

  if (selected) return <ProjectWorkspace project={selected} onBack={() => setSelectedId(null)} />;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Project Preparation &amp; Portfolio Centre</h1>
        <p className="mt-0.5 max-w-3xl text-sm text-muted-foreground">
          Prepare to explain your projects confidently in interviews. Documented project facts are shown
          separately from your own working notes — never invent implementation details, and verify every
          resume claim with evidence before quoting it.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((p) => {
          const ready = p.claims.filter((c) => c.status === 'Ready to Explain').length;
          const unverified = p.claims.filter((c) => c.status === 'Unverified').length;
          return (
            <button key={p.id} onClick={() => setSelectedId(p.id)}
              className="rounded-xl border bg-card p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">{p.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{p.summary}</p>
                </div>
                <ShieldCheck className={cn('h-5 w-5 shrink-0',
                  unverified === 0 && p.claims.length > 0 ? 'text-success' : 'text-warning')} />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.claims.length > 0 && (
                  <>
                    <Badge variant="secondary" className="text-[10px]">{p.claims.length} resume claims</Badge>
                    {unverified > 0 && (
                      <Badge variant="destructive" className="text-[10px]">{unverified} unverified</Badge>
                    )}
                    {ready > 0 && <Badge className="text-[10px]">{ready} ready to explain</Badge>}
                  </>
                )}
                <Badge variant="outline" className="text-[10px]">
                  {p.interviewQuestions.length} prep questions
                </Badge>
              </div>
              <p className="mt-3 text-xs font-medium text-primary">Open preparation workspace →</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ProjectWorkspace({ project, onBack }: { project: Project; onBack: () => void }) {
  const updateProject = useStore((s) => s.updateProject);
  const updateClaim = useStore((s) => s.updateClaim);
  const addIQ = useStore((s) => s.addProjectInterviewQuestion);
  const updateAnswer = useStore((s) => s.updateProjectInterviewAnswer);
  const [newQuestion, setNewQuestion] = useState('');

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button onClick={onBack} className="text-sm text-primary hover:underline">← All projects</button>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{project.summary}</p>
      </div>

      <SectionCard title="Documented project facts (from your records — not invented)">
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {project.documentedFacts.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              {f}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          These are recorded facts from the project description. Anything you add in the workspace below is
          your own preparation material and is kept separate.
        </p>
      </SectionCard>

      {project.claims.length > 0 && (
        <SectionCard title="Resume claims — verification checklist">
          <p className="mb-3 text-xs text-muted-foreground">
            These numbers appeared in resume discussions but have <strong>no confirmed evidence yet</strong>.
            Verify each one before stating it in an interview.
          </p>
          <div className="space-y-2">
            {project.claims.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{c.claim}</p>
                  <Input value={c.evidenceNote} placeholder="Add evidence: source, calculation, or measurement…"
                    onChange={(e) => updateClaim(project.id, c.id, { evidenceNote: e.target.value })}
                    className="mt-1.5 h-8 text-xs" />
                </div>
                <Select value={c.status}
                  onValueChange={(v) => updateClaim(project.id, c.id, { status: v as Project['claims'][number]['status'] })}>
                  <SelectTrigger className="h-8 w-44 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CLAIM_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <Tabs defaultValue="workspace">
        <TabsList>
          <TabsTrigger value="workspace">Explanation workspace</TabsTrigger>
          <TabsTrigger value="questions">Interview Q&amp;A</TabsTrigger>
        </TabsList>
        <TabsContent value="workspace" className="space-y-3 pt-3">
          {WORKSPACE_FIELDS.map((f) => (
            <div key={f.key} className="space-y-1.5 rounded-lg border p-3">
              <Label htmlFor={`ws-${f.key}`}>{f.label}</Label>
              <p className="text-xs text-muted-foreground">{f.hint}</p>
              <Textarea id={`ws-${f.key}`} value={project.workspace[f.key]}
                onChange={(e) => updateProject(project.id, { workspace: { ...project.workspace, [f.key]: e.target.value } })}
                className="min-h-[60px]" />
            </div>
          ))}
        </TabsContent>
        <TabsContent value="questions" className="space-y-3 pt-3">
          {project.interviewQuestions.map((q, i) => (
            <div key={i} className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-medium">{q.question}</p>
              <Textarea value={q.answer}
                onChange={(e) => updateAnswer(project.id, i, e.target.value)}
                placeholder="Draft your answer — only real, documented details." className="min-h-[60px]" />
            </div>
          ))}
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="pq-new">Add a project question</Label>
              <Input id="pq-new" value={newQuestion} onChange={(e) => setNewQuestion(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => {
              if (newQuestion.trim()) { addIQ(project.id, newQuestion.trim()); setNewQuestion(''); }
            }}>Add</Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
