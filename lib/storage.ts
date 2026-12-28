import type { AppState } from '@/types';
import { buildSeedState } from '@/data/seed';

const STORAGE_KEY = 'preppilot-state-v1';
export const DATA_VERSION = 1;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function validateState(value: unknown): AppState | null {
  if (!isRecord(value)) return null;
  if (typeof value.profile !== 'object' || value.profile === null) return null;
  if (!Array.isArray(value.topics)) return null;
  return migrateState(value as unknown as AppState);
}

// Fill fields added after the first release so older saved data stays readable.
function migrateState(s: AppState): AppState {
  const seed = buildSeedState();
  const p = s.profile as unknown as Record<string, unknown>;
  const prefs = (p.notificationPreferences && typeof p.notificationPreferences === 'object'
    ? p.notificationPreferences
    : {}) as Record<string, unknown>;
  const ah = (p.activeHours && typeof p.activeHours === 'object' ? p.activeHours : {}) as Record<string, unknown>;
  const profile: AppState['profile'] = {
    ...seed.profile,
    ...s.profile,
    timeFormat: p.timeFormat === 24 ? 24 : 12,
    activeHours: { ...seed.profile.activeHours, ...ah },
    notificationPreferences: { ...seed.profile.notificationPreferences, ...prefs },
  };
  return {
    ...seed,
    ...s,
    profile,
    activities: (s.activities || []).map((a) => ({
      ...a,
      reminder: a.reminder ?? 'none',
      recurring: a.recurring ?? 'none',
    })),
    plannerSessions: (s.plannerSessions || []).map((ps) => ({
      ...ps,
      reminder: ps.reminder ?? 'none',
      rescheduledFrom: ps.rescheduledFrom ?? null,
    })),
    focusSessions: (s.focusSessions || []).map((f) => ({
      ...f,
      linkedActivityId: f.linkedActivityId ?? null,
      linkedSessionId: f.linkedSessionId ?? null,
    })),
    unscheduledTasks: s.unscheduledTasks || [],
    notifications: s.notifications || [],
  };
}

export function loadState(): AppState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateState(parsed);
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable — persistence is best effort
  }
}

export function clearStoredState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function exportToJSON(state: AppState): string {
  return JSON.stringify({ ...state, version: DATA_VERSION, exportedAt: new Date().toISOString() }, null, 2);
}

export function importFromJSON(json: string): AppState {
  const parsed: unknown = JSON.parse(json);
  const state = validateState(parsed);
  if (!state) throw new Error('This file does not look like a PrepPilot backup.');
  return { ...state, version: DATA_VERSION };
}

export { buildSeedState };
