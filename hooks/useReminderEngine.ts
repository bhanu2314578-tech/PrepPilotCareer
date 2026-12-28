import { useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { useCurrentTime } from '@/hooks/useCurrentTime';
import {
  activitiesForDate,
  REMINDER_OFFSET_MINUTES,
  showBrowserNotification,
  playChime,
} from '@/lib/time';
import { minutesToTime } from '@/lib/analytics';

/**
 * Central reminder engine: scans scheduled items once per minute and fires
 * in-app notifications (plus browser notifications when opted in) without
 * repeating for the same occurrence. Background delivery when the tab is
 * closed needs a service worker + push backend — this runs while the app
 * is open, which the Settings page states honestly.
 */
export function useReminderEngine(): void {
  const hydrated = useStore((s) => s.hydrated);
  const addNotification = useStore((s) => s.addNotification);
  const now = useCurrentTime();
  const firedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!hydrated) return;
    const state = useStore.getState();
    const prefs = state.profile.notificationPreferences;
    const browserAllowed =
      prefs.browserNotifications &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted';

    const today = now.date;
    const items: { key: string; fireAt: number; title: string; body: string; href: string }[] = [];

    for (const a of activitiesForDate(state.activities, today)) {
      const off = a.reminder ? REMINDER_OFFSET_MINUTES[a.reminder] : null;
      if (off === null || off === undefined) continue;
      items.push({
        key: `activity:${a.id}:${today}:${a.startMinutes}`,
        fireAt: a.startMinutes - off,
        title: a.title,
        body: `${off === 0 ? 'Starting now' : `Starts in ${off} min`} — ${minutesToTime(a.startMinutes)}`,
        href: '/my-day',
      });
    }

    for (const ps of state.plannerSessions) {
      if (ps.date !== today) continue;
      const off = ps.reminder ? REMINDER_OFFSET_MINUTES[ps.reminder] : null;
      if (off === null || off === undefined) continue;
      items.push({
        key: `session:${ps.id}:${ps.date}:${ps.startMinutes}`,
        fireAt: ps.startMinutes - off,
        title: ps.title,
        body: `${off === 0 ? 'Starting now' : `Starts in ${off} min`} — ${minutesToTime(ps.startMinutes)}`,
        href: '/planner',
      });
    }

    for (const it of items) {
      if (now.minutes < it.fireAt) continue;
      if (now.minutes > it.fireAt + 5) continue; // stale — don't flood after opening the app late
      if (firedRef.current.has(it.key)) continue;
      firedRef.current.add(it.key);
      addNotification({
        kind: 'upcoming_session',
        title: it.title,
        body: it.body,
        date: today,
        time: minutesToTime(it.fireAt),
        href: it.href,
      });
      if (browserAllowed) showBrowserNotification(it.title, it.body);
      if (prefs.sound) playChime();
    }

    if (prefs.dailyStudyReminder) {
      const [h, m] = state.profile.studyStartTime.split(':').map(Number);
      const fireAt = h * 60 + m;
      const key = `daily-study:${today}`;
      if (now.minutes >= fireAt && now.minutes <= fireAt + 30 && !firedRef.current.has(key)) {
        firedRef.current.add(key);
        addNotification({
          kind: 'daily_study',
          title: 'Time for your study block',
          body: `Your daily study window starts at ${state.profile.studyStartTime}.`,
          date: today,
          time: state.profile.studyStartTime,
          href: '/my-day',
        });
        if (browserAllowed) showBrowserNotification('Time for your study block', `Your daily study window starts at ${state.profile.studyStartTime}.`);
        if (prefs.sound) playChime();
      }
    }

    if (prefs.dailyReviewPrompt) {
      const fireAt = 21 * 60;
      const key = `daily-review:${today}`;
      if (now.minutes >= fireAt && now.minutes <= fireAt + 60 && !firedRef.current.has(key)) {
        const already = state.dailyReviews.some((d) => d.date === today);
        if (!already) {
          firedRef.current.add(key);
          addNotification({
            kind: 'daily_review',
            title: 'Daily review pending',
            body: 'Take two minutes to record how today went.',
            date: today,
            time: '21:00',
            href: '/my-day',
          });
          if (browserAllowed) showBrowserNotification('Daily review pending', 'Take two minutes to record how today went.');
        }
      }
    }
  }, [now, hydrated, addNotification]);
}
