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
  return value as unknown as AppState;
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
