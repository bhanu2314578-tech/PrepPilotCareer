# Project memory

## Product intent & audience

- PrepPilot: a personal interview-prep productivity app (Next.js) for a single user balancing a 10 AM–7 PM work schedule with evening study (revision slot ~11:45 PM).
- Core domains: daily routine planning, weekly scheduling assistant, career roadmaps (AI/ML, Python/Automation, Full-Stack with weighted focus ~50/30/20), a 30-day starter curriculum, learning sessions with an 8-step checklist, coding practice, projects, interview/mock tracking, notes/revision, and honest analytics.
- Single-user, local-first: all data persists in the browser (localStorage-style), surviving refreshes; JSON export/import in Settings for backup, plus demo restore and confirmed data clearing.
- Sharing/archiving: Settings exposes CSV exports (study plan, next-30-days schedule, 28-day completion log) and a print-window PDF progress report, alongside the unchanged JSON backup.

## Brand personality & voice

- Honest, structured, coach-like: the app never inflates progress — unverified claims, missed sessions, and self-assessments are surfaced truthfully (e.g., project cost-estimation claims live in a verification checklist defaulting to "Unverified"; assessment scores never auto-upgrade mastery; missed sessions require manual rescheduling, never auto-completed).

## Visual design & UX direction

- Tailwind CSS + shadcn/ui components, Lucide React icons (lucide-react for logos per `.bolt/prompt`).
- Light/dark theme support; fully responsive with mobile layouts.
- Dashboard-style patterns: rings/progress charts (daily goal ring, streak), time-based greeting, weekly study bar chart, 7-day planner grid, month calendar combining sessions/routine/interviews/mocks, card and table view toggles, filterable trackers, countdowns, trend charts.
- Interactions: drag-to-swap time slots, inline editing (routine, mastery, priority), scheduling assistant fills free evening slots by priority without overbooking, direct completion of priorities from Overview, skip/pause and extendable days in the 30-day roadmap, confirmation dialogs for destructive actions.
- Settings grouping pattern: related utilities live in labeled sections (e.g., "Share and archive progress" for exports); PDF export uses a print window ("Save as PDF") with a pop-up-blocked hint, while CSVs download directly for Excel/Sheets.

## Decisions, constraints & rationale

- Build issues resolved: corrupted `.next` cache from interrupted runs (fixed by clean rebuild); SWC/WASM minifier corrupting output chunks — disabled SWC minification. All 20 routes compile; typecheck clean; dead code removed.
- Client-side hooks in Server Component files require the `"use client"` directive (per `.bolt/prompt` global instructions; referenced, not restated).
- No extra UI/icon/theme packages beyond the default stack unless necessary or requested.
- Separate documented facts from personal notes on project cards; weak-topic detection drives coding-practice filtering and roadmap flagging.
- Weekly planner's scheduling assistant: fills free evening slots from pending tasks ordered by priority, never overbooks, and surfaces missed sessions for rescheduling.
- Export strategy: no new export libraries — CSVs generated client-side as downloadable files; PDF via browser print window to avoid adding a PDF package. Export payloads include full detail (mastery, confidence, checklist progress, next revision, planned vs actual hours, session statuses).
- Backup division of labor: JSON for full data restore/import; CSV/PDF for human-readable sharing and archiving.

## Open questions & assumptions

- Assumed the weekday routine applies only to workdays; weekend handling exists but exact weekend schedule content is user-defined.
- Whether backup/export should later move beyond browser-local storage (sync/cloud) is unresolved.
- Whether the SWC minification disable should be made permanent in config or revisited after toolchain updates.
- PDF export depends on browser pop-up/print behavior; whether a dedicated in-app report view is preferred over the print window is undecided.