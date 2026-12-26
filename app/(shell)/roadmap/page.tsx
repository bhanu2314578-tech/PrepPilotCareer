'use client';

import { useState } from 'react';
import { Target } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { SectionCard, TRACK_META, CircularProgress } from '@/components/shared';
import { useStore } from '@/store/useStore';
import { Link } from 'lucide-react';
import { actualMinutesOnDate, todayStr, addDays, fmtMinutes, daysBetween } from '@/lib/analytics';

const TRACKS = [
  { id: 'aiml', href: '/roadmap/aiml' },
  { id: 'python', href: '/roadmap/python' },
  { id: 'fullstack', href: '/roadmap/fullstack' },
] as const;

export default function RoadmapIndexPage() {
  const state = useStore();

  const readiness = (trackId: string) => {
    const topics = state.topics.filter((t) => t.trackId === trackId);
    if (!topics.length) return 0;
    const weight: Record<string, number> = {
      'Not Started': 0, 'Beginner': 0.2, 'Learning': 0.4, 'Practicing': 0.55,
      'Needs Revision': 0.3, 'Intermediate': 0.7, 'Advanced': 0.85, 'Interview Ready': 1,
    };
    return Math.round((topics.reduce((s, t) => s + weight[t.mastery], 0) / topics.length) * 100);
  };

  const nextInterview = [...state.interviews]
    .filter((i) => daysBetween(todayStr(), i.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const last7 = Array.from({ length: 7 }, (_, i) => addDays(todayStr(), -6 + i));
  const weekMinutes = last7.reduce((sum, d) => sum + actualMinutesOnDate(state, d), 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Career Roadmap</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Three tracks, one goal: become genuinely interview-ready. Target allocation 50 / 30 / 20.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {TRACKS.map(({ id, href }) => {
          const topics = state.topics.filter((t) => t.trackId === id);
          const done = topics.filter(
            (t) => ['Intermediate', 'Advanced', 'Interview Ready'].includes(t.mastery)
          ).length;
          const percent = topics.length ? Math.round((done / topics.length) * 100) : 0;
          return (
            <a key={id} href={href}
              className="group rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg">
              <div className="flex items-center justify-between">
                <span className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: TRACK_META[id].color }} />
                <Target className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
              </div>
              <h2 className="mt-3 text-base font-semibold">{TRACK_META[id].label}</h2>
              <Progress value={percent} className="mt-3 h-2" />
              <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                {done}/{topics.length} topics · readiness {readiness(id)}%
              </p>
              <p className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Open track <Link className="h-3 w-3" />
              </p>
            </a>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <SectionCard title="Allocation target">
          <div className="space-y-2">
            {state.allocations.map((a) => (
              <div key={a.trackId} className="flex items-center gap-2 text-sm">
                <span className="w-36 truncate">{a.name}</span>
                <Progress value={a.targetPercent} className="h-1.5 flex-1" />
                <span className="w-10 text-right tabular-nums text-muted-foreground">{a.targetPercent}%</span>
              </div>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="Study last 7 days">
          <p className="text-2xl font-semibold tabular-nums">{fmtMinutes(weekMinutes)}</p>
          <p className="text-xs text-muted-foreground">
            Weekly target {state.profile.weeklyStudyTargetHours}h
          </p>
        </SectionCard>
        <SectionCard title="Next interview">
          {nextInterview ? (
            <>
              <p className="text-sm font-medium">{nextInterview.company}</p>
              <p className="text-xs text-muted-foreground">
                {nextInterview.round} · in {daysBetween(todayStr(), nextInterview.date)} days
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No upcoming interviews scheduled.</p>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
