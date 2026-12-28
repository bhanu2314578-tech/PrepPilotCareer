'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { ActivityCategoryId, Priority, TrackId } from '@/types';

export const CATEGORY_META: Record<ActivityCategoryId, { label: string; color: string }> = {
  work: { label: 'Work', color: '#64748b' },
  aiml: { label: 'AI/ML Study', color: '#7c6ff0' },
  python: { label: 'Python Practice', color: '#22b8cf' },
  fullstack: { label: 'Full-Stack Practice', color: '#40c057' },
  interview: { label: 'Interview Prep', color: '#f76707' },
  revision: { label: 'Revision', color: '#e64980' },
  personal: { label: 'Personal Time', color: '#9775fa' },
  break: { label: 'Break', color: '#adb5bd' },
};

const EXTRA_CATEGORY_META: Record<string, { label: string; color: string }> = {
  deep_learning: { label: 'Deep Learning', color: '#e8590c' },
  genai: { label: 'GenAI / LLM', color: '#0ca678' },
  mock_interview: { label: 'Mock Interview', color: '#d6336c' },
  aptitude: { label: 'Aptitude & Core Subjects', color: '#f59f00' },
  career: { label: 'Career & Applications', color: '#4c6ef5' },
};

export function categoryMeta(id: string): { label: string; color: string } {
  return EXTRA_CATEGORY_META[id] ?? CATEGORY_META[id as ActivityCategoryId] ?? { label: id, color: '#64748b' };
}

export const ALL_CATEGORIES: { id: ActivityCategoryId; label: string; color: string }[] = [
  ...Object.entries(CATEGORY_META).map(([id, m]) => ({ id: id as ActivityCategoryId, label: m.label, color: m.color })),
  ...Object.entries(EXTRA_CATEGORY_META).map(([id, m]) => ({ id: id as ActivityCategoryId, label: m.label, color: m.color })),
];

export const TRACK_META: Record<TrackId, { label: string; color: string }> = {
  aiml: { label: 'AI/ML Engineer', color: '#7c6ff0' },
  python: { label: 'Python / Automation', color: '#22b8cf' },
  fullstack: { label: 'Full-Stack Developer', color: '#40c057' },
};

const PRIORITY_META: Record<Priority, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  high: { label: 'High', variant: 'default' },
  medium: { label: 'Medium', variant: 'secondary' },
  low: { label: 'Low', variant: 'outline' },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority];
  return (
    <Badge variant={meta.variant} className="text-[11px]">
      {meta.label}
    </Badge>
  );
}

export function TrackBadge({ trackId }: { trackId: TrackId }) {
  const meta = TRACK_META[trackId];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{ backgroundColor: `${meta.color}1a`, color: meta.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}

export function StatCard({
  label, value, hint, icon,
}: { label: string; value: string | number; hint?: string; icon?: React.ReactNode }) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          {icon && <span className="text-muted-foreground">{icon}</span>}
        </div>
        <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export function SectionCard({
  title, action, children, className,
}: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function CircularProgress({
  value, size = 120, strokeWidth = 10, label, sublabel,
}: { value: number; size?: number; strokeWidth?: number; label?: string; sublabel?: string }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} radius={radius} fill="none"
          strokeWidth={strokeWidth} className="stroke-muted" />
        <circle cx={size / 2} cy={size / 2} radius={radius} fill="none"
          strokeWidth={strokeWidth} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          stroke="hsl(var(--primary))" className="transition-all duration-500" />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-xl font-semibold tabular-nums">{label ?? `${Math.round(value)}%`}</span>
        {sublabel && <span className="text-[10px] text-muted-foreground">{sublabel}</span>}
      </div>
    </div>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return <Progress value={value} className={cn('h-2', className)} />;
}

export function EmptyState({
  title, description, action,
}: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
