'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard, Sun, CalendarDays, Calendar, Map, BookOpen, Code2,
  FolderKanban, Briefcase, Mic, StickyNote, BarChart3, Settings, ChevronLeft,
  Menu, X, Timer,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { FocusTimerWidget } from '@/components/FocusTimerWidget';
import { NotificationBell } from '@/components/layout/NotificationBell';

export const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/my-day', label: 'My Day', icon: Sun },
  { href: '/planner', label: 'Weekly Planner', icon: CalendarDays },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/roadmap', label: 'Career Roadmap', icon: Map },
  { href: '/learning', label: 'Learning Centre', icon: BookOpen },
  { href: '/coding', label: 'Coding Practice', icon: Code2 },
  { href: '/projects', label: 'Project Preparation', icon: FolderKanban },
  { href: '/interviews', label: 'Interview Tracker', icon: Briefcase },
  { href: '/mock-interviews', label: 'Mock Interviews', icon: Mic },
  { href: '/notes', label: 'Notes & Revision', icon: StickyNote },
  { href: '/insights', label: 'Insights & Analytics', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Timer className="h-4 w-4" />
        </div>
        {!collapsed && (
          <span className="truncate text-sm font-semibold tracking-tight">PrepPilot</span>
        )}
        <Button
          variant="ghost" size="icon" className="ml-auto hidden lg:inline-flex"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')} />
        </Button>
      </div>
      <nav className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto p-2">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
              collapsed && 'lg:justify-center lg:px-2',
              isActive(item.href)
                ? 'bg-primary/10 font-medium text-primary'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
            title={item.label}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        ))}
      </nav>
      <div className="border-t p-3">
        <FocusTimerWidget collapsed={collapsed} />
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden border-r bg-card transition-all duration-200 lg:block',
          collapsed ? 'w-16' : 'w-60'
        )}
      >
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r bg-card shadow-xl">
            <div className="flex justify-end p-2">
              <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="h-4 w-4" />
              </Button>
            </div>
            {sidebar}
          </aside>
        </div>
      )}

      <div className={cn('flex min-h-screen flex-1 flex-col transition-all', collapsed ? 'lg:pl-16' : 'lg:pl-60')}>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur lg:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
          <span className="text-sm font-semibold">PrepPilot</span>
          <span className="ml-auto"><NotificationBell /></span>
        </header>
        <div className="fixed right-4 top-4 z-30 hidden lg:block">
          <NotificationBell />
        </div>
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
