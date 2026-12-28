import { create } from 'zustand';
import type {
  AppState, Topic, CodingQuestion, Project, Interview, MockInterview, Note,
  RevisionItem, DayActivity, PlannerSession, FocusSession, RoadmapDay,
  DailyReview, Profile, TrackAllocation, MasteryLevel, UnscheduledTask,
  AppNotification, NotificationKind,
} from '@/types';
import { buildSeedState, LEARNING_CHECKLIST } from '@/data/seed';
import { loadState, saveState, clearStoredState, DATA_VERSION } from '@/lib/storage';

export const useTheme = create<{ theme: 'light' | 'dark'; setTheme: (t: 'light' | 'dark') => void }>((set) => ({
  theme: 'light',
  setTheme: (theme) => {
    set({ theme });
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      try { localStorage.setItem('preppilot-theme', theme); } catch { /* ignore */ }
    }
  },
}));

export function initTheme() {
  if (typeof window === 'undefined') return;
  try {
    const stored = localStorage.getItem('preppilot-theme');
    const dark = stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) {
      document.documentElement.classList.add('dark');
      useTheme.setState({ theme: 'dark' });
    }
  } catch { /* ignore */ }
}

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

interface Actions {
  hydrated: boolean;
  hydrate: () => void;
  resetDemo: () => void;
  clearAll: () => void;
  replaceAll: (s: AppState) => void;

  updateProfile: (p: Partial<Profile>) => void;
  updateAllocations: (a: TrackAllocation[]) => void;

  addTopic: (t?: Partial<Topic>) => Topic;
  updateTopic: (id: string, p: Partial<Topic>) => void;
  deleteTopic: (id: string) => void;
  toggleTopicChecklist: (id: string, index: number) => void;
  addTopicResource: (id: string, title: string, url: string) => void;
  deleteTopicResource: (id: string, resourceId: string) => void;
  addTopicInterviewQuestion: (id: string, question: string) => void;
  updateTopicInterviewAnswer: (id: string, qIndex: number, answer: string) => void;
  deleteTopicInterviewQuestion: (id: string, qIndex: number) => void;
  recordRevision: (id: string, note: string) => void;
  toggleTopicWeak: (id: string) => void;
  setTopicAssessment: (id: string, score: number, mastery: MasteryLevel) => void;

  addCodingQuestion: (q?: Partial<CodingQuestion>) => void;
  updateCodingQuestion: (id: string, p: Partial<CodingQuestion>) => void;
  deleteCodingQuestion: (id: string) => void;

  updateProject: (id: string, p: Partial<Project>) => void;
  updateClaim: (projectId: string, claimId: string, p: Partial<Project['claims'][number]>) => void;
  addProjectInterviewQuestion: (id: string, question: string) => void;
  updateProjectInterviewAnswer: (id: string, qIndex: number, answer: string) => void;

  addInterview: (i?: Partial<Interview>) => void;
  updateInterview: (id: string, p: Partial<Interview>) => void;
  deleteInterview: (id: string) => void;

  addMockInterview: (m?: Partial<MockInterview>) => void;
  updateMockInterview: (id: string, p: Partial<MockInterview>) => void;
  deleteMockInterview: (id: string) => void;

  addNote: (n?: Partial<Note>) => void;
  updateNote: (id: string, p: Partial<Note>) => void;
  deleteNote: (id: string) => void;

  addRevisionItem: (r?: Partial<RevisionItem>) => void;
  updateRevisionItem: (id: string, p: Partial<RevisionItem>) => void;
  deleteRevisionItem: (id: string) => void;
  toggleRevisionDone: (id: string) => void;

  addActivity: (a?: Partial<DayActivity>) => void;
  updateActivity: (id: string, p: Partial<DayActivity>) => void;
  deleteActivity: (id: string) => void;
  toggleActivityCompleted: (id: string) => void;

  saveDailyReview: (r: DailyReview) => void;

  addPlannerSession: (s?: Partial<PlannerSession>) => void;
  updatePlannerSession: (id: string, p: Partial<PlannerSession>) => void;
  deletePlannerSession: (id: string) => void;
  togglePlannerSessionCompleted: (id: string) => void;

  addUnscheduledTask: (t?: Partial<UnscheduledTask>) => void;
  updateUnscheduledTask: (id: string, p: Partial<UnscheduledTask>) => void;
  deleteUnscheduledTask: (id: string) => void;
  toggleUnscheduledTask: (id: string) => void;
  scheduleUnscheduledTask: (taskId: string, date: string, startMinutes: number) => void;

  addNotification: (n: Omit<AppNotification, 'id' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  addFocusSession: (f: Omit<FocusSession, 'id'>) => void;

  updateRoadmapDay: (dayNumber: number, p: Partial<RoadmapDay>) => void;
  toggleRoadmapTask: (dayNumber: number, taskId: string) => void;
  addRoadmapDay: () => void;
  setRoadmapAnchor: (date: string) => void;
}

export type Store = AppState & Actions;

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export const useStore = create<Store>((set, get) => ({
  ...(buildSeedState()),
  hydrated: false,

  hydrate: () => {
    const stored = loadState();
    if (stored) {
      set({ ...stored, hydrated: true });
    } else {
      const seed = buildSeedState();
      set({ ...seed, hydrated: true });
      saveState(seed);
    }
  },

  resetDemo: () => {
    const seed = buildSeedState();
    set({ ...seed, hydrated: true });
    saveState(seed);
  },

  clearAll: () => {
    clearStoredState();
    const seed = buildSeedState();
    set({ ...seed, hydrated: true });
    saveState(seed);
  },

  replaceAll: (s) => {
    const next = { ...s, version: DATA_VERSION, hydrated: true };
    set(next);
    saveState(next);
  },

  updateProfile: (p) => set((s) => {
    const next = { ...s, profile: { ...s.profile, ...p } };
    saveState(next);
    return next;
  }),

  updateAllocations: (a) => set((s) => {
    const next = { ...s, allocations: a };
    saveState(next);
    return next;
  }),

  addTopic: (t) => {
    const now = new Date().toISOString();
    const topic: Topic = {
      id: uid(), trackId: 'aiml', groupKey: 'A', groupName: 'Python for ML', title: 'New topic',
      objective: '', difficulty: 'Beginner', prerequisites: [], mastery: 'Not Started',
      priority: 'medium', deadline: null, resources: [], notes: '', confidence: 1,
      assessmentScore: null, weak: false, checklist: [...LEARNING_CHECKLIST],
      checklistDone: LEARNING_CHECKLIST.map(() => false),
      interviewQuestions: [], revisionHistory: [], nextRevisionDate: null, createdAt: now, ...t,
    };
    set((s) => { const n = { ...s, topics: [topic, ...s.topics] }; saveState(n); return n; });
    return topic;
  },
  updateTopic: (id, p) => set((s) => {
    const n = { ...s, topics: s.topics.map((t) => (t.id === id ? { ...t, ...p } : t)) };
    saveState(n); return n;
  }),
  deleteTopic: (id) => set((s) => {
    const n = { ...s, topics: s.topics.filter((t) => t.id !== id) };
    saveState(n); return n;
  }),
  toggleTopicChecklist: (id, index) => set((s) => {
    const n = {
      ...s,
      topics: s.topics.map((t) => {
        if (t.id !== id) return t;
        const done = [...t.checklistDone];
        done[index] = !done[index];
        return { ...t, checklistDone: done };
      }),
    };
    saveState(n); return n;
  }),
  addTopicResource: (id, title, url) => set((s) => {
    const n = {
      ...s,
      topics: s.topics.map((t) => t.id === id
        ? { ...t, resources: [...t.resources, { id: uid(), title, url }] } : t),
    };
    saveState(n); return n;
  }),
  deleteTopicResource: (id, resourceId) => set((s) => {
    const n = {
      ...s,
      topics: s.topics.map((t) => t.id === id
        ? { ...t, resources: t.resources.filter((r) => r.id !== resourceId) } : t),
    };
    saveState(n); return n;
  }),
  addTopicInterviewQuestion: (id, question) => set((s) => {
    const n = {
      ...s,
      topics: s.topics.map((t) => t.id === id
        ? { ...t, interviewQuestions: [...t.interviewQuestions, { question, answer: '' }] } : t),
    };
    saveState(n); return n;
  }),
  updateTopicInterviewAnswer: (id, qIndex, answer) => set((s) => {
    const n = {
      ...s,
      topics: s.topics.map((t) => {
        if (t.id !== id) return t;
        const qs = t.interviewQuestions.map((q, i) => (i === qIndex ? { ...q, answer } : q));
        return { ...t, interviewQuestions: qs };
      }),
    };
    saveState(n); return n;
  }),
  deleteTopicInterviewQuestion: (id, qIndex) => set((s) => {
    const n = {
      ...s,
      topics: s.topics.map((t) => {
        if (t.id !== id) return t;
        return { ...t, interviewQuestions: t.interviewQuestions.filter((_, i) => i !== qIndex) };
      }),
    };
    saveState(n); return n;
  }),
  recordRevision: (id, note) => set((s) => {
    const n = {
      ...s,
      topics: s.topics.map((t) => t.id === id
        ? { ...t, revisionHistory: [...t.revisionHistory, { id: uid(), date: todayStr(), note }] }
        : t),
    };
    saveState(n); return n;
  }),
  toggleTopicWeak: (id) => set((s) => {
    const n = { ...s, topics: s.topics.map((t) => (t.id === id ? { ...t, weak: !t.weak } : t)) };
    saveState(n); return n;
  }),
  setTopicAssessment: (id, score, mastery) => set((s) => {
    const n = {
      ...s,
      topics: s.topics.map((t) => (t.id === id ? { ...t, assessmentScore: score, mastery } : t)),
    };
    saveState(n); return n;
  }),

  addCodingQuestion: (q) => set((s) => {
    const item: CodingQuestion = {
      id: uid(), track: 'Python', title: 'New question', topic: '', difficulty: 'Easy',
      url: '', statement: '', status: 'To Do', attemptedDate: null, timeSpentMinutes: 0,
      notes: '', mistakes: '', confidence: 1, createdAt: new Date().toISOString(), ...q,
    };
    const n = { ...s, codingQuestions: [item, ...s.codingQuestions] };
    saveState(n); return n;
  }),
  updateCodingQuestion: (id, p) => set((s) => {
    const n = { ...s, codingQuestions: s.codingQuestions.map((q) => (q.id === id ? { ...q, ...p } : q)) };
    saveState(n); return n;
  }),
  deleteCodingQuestion: (id) => set((s) => {
    const n = { ...s, codingQuestions: s.codingQuestions.filter((q) => q.id !== id) };
    saveState(n); return n;
  }),

  updateProject: (id, p) => set((s) => {
    const n = { ...s, projects: s.projects.map((pr) => (pr.id === id ? { ...pr, ...p } : pr)) };
    saveState(n); return n;
  }),
  updateClaim: (projectId, claimId, p) => set((s) => {
    const n = {
      ...s,
      projects: s.projects.map((pr) => pr.id === projectId
        ? { ...pr, claims: pr.claims.map((c) => (c.id === claimId ? { ...c, ...p } : c)) }
        : pr),
    };
    saveState(n); return n;
  }),
  addProjectInterviewQuestion: (id, question) => set((s) => {
    const n = {
      ...s,
      projects: s.projects.map((pr) => pr.id === id
        ? { ...pr, interviewQuestions: [...pr.interviewQuestions, { question, answer: '' }] } : pr),
    };
    saveState(n); return n;
  }),
  updateProjectInterviewAnswer: (id, qIndex, answer) => set((s) => {
    const n = {
      ...s,
      projects: s.projects.map((pr) => {
        if (pr.id !== id) return pr;
        const qs = pr.interviewQuestions.map((q, i) => (i === qIndex ? { ...q, answer } : q));
        return { ...pr, interviewQuestions: qs };
      }),
    };
    saveState(n); return n;
  }),

  addInterview: (i) => set((s) => {
    const item: Interview = {
      id: uid(), company: '', jobTitle: '', trackId: 'aiml', jdUrl: '',
      date: todayStr(), time: '10:00', round: 'Technical Round', type: 'Online',
      prepStatus: 'Not Prepared', prepCompletion: 0, topicsToRevise: [], notes: '',
      postInterviewFeedback: '', linkedTopicIds: [], linkedProjectIds: [],
      createdAt: new Date().toISOString(), ...i,
    };
    const n = { ...s, interviews: [item, ...s.interviews] };
    saveState(n); return n;
  }),
  updateInterview: (id, p) => set((s) => {
    const n = { ...s, interviews: s.interviews.map((i) => (i.id === id ? { ...i, ...p } : i)) };
    saveState(n); return n;
  }),
  deleteInterview: (id) => set((s) => {
    const n = { ...s, interviews: s.interviews.filter((i) => i.id !== id) };
    saveState(n); return n;
  }),

  addMockInterview: (m) => set((s) => {
    const item: MockInterview = {
      id: uid(), date: todayStr(), role: '', trackId: 'aiml', category: 'Python',
      questions: [], overallScore: 0, strengths: '', weaknesses: '',
      revisionTopics: [], feedback: '', improvementTasks: [],
      createdAt: new Date().toISOString(), ...m,
    };
    const n = { ...s, mockInterviews: [item, ...s.mockInterviews] };
    saveState(n); return n;
  }),
  updateMockInterview: (id, p) => set((s) => {
    const n = { ...s, mockInterviews: s.mockInterviews.map((m) => (m.id === id ? { ...m, ...p } : m)) };
    saveState(n); return n;
  }),
  deleteMockInterview: (id) => set((s) => {
    const n = { ...s, mockInterviews: s.mockInterviews.filter((m) => m.id !== id) };
    saveState(n); return n;
  }),

  addNote: (nt) => set((s) => {
    const now = new Date().toISOString();
    const item: Note = {
      id: uid(), title: 'New note', category: 'General', tags: [], content: '',
      pinned: false, weak: false, topicId: null, resourceLinks: [],
      createdAt: now, updatedAt: now, ...nt,
    };
    const n = { ...s, notes: [item, ...s.notes] };
    saveState(n); return n;
  }),
  updateNote: (id, p) => set((s) => {
    const n = {
      ...s,
      notes: s.notes.map((nt) => (nt.id === id ? { ...nt, ...p, updatedAt: new Date().toISOString() } : nt)),
    };
    saveState(n); return n;
  }),
  deleteNote: (id) => set((s) => {
    const n = { ...s, notes: s.notes.filter((nt) => nt.id !== id) };
    saveState(n); return n;
  }),

  addRevisionItem: (r) => set((s) => {
    const item: RevisionItem = {
      id: uid(), topicTitle: '', reason: '', lastRevisedDate: null,
      nextRevisionDate: todayStr(), mastery: 'Beginner', done: false, ...r,
    };
    const n = { ...s, revisionItems: [item, ...s.revisionItems] };
    saveState(n); return n;
  }),
  updateRevisionItem: (id, p) => set((s) => {
    const n = { ...s, revisionItems: s.revisionItems.map((r) => (r.id === id ? { ...r, ...p } : r)) };
    saveState(n); return n;
  }),
  deleteRevisionItem: (id) => set((s) => {
    const n = { ...s, revisionItems: s.revisionItems.filter((r) => r.id !== id) };
    saveState(n); return n;
  }),
  toggleRevisionDone: (id) => set((s) => {
    const n = {
      ...s,
      revisionItems: s.revisionItems.map((r) => {
        if (r.id !== id) return r;
        const done = !r.done;
        return {
          ...r, done,
          lastRevisedDate: done ? todayStr() : r.lastRevisedDate,
          nextRevisionDate: done ? todayStr() : r.nextRevisionDate,
        };
      }),
    };
    saveState(n); return n;
  }),

  addActivity: (a) => set((s) => {
    const item: DayActivity = {
      id: uid(), date: todayStr(), title: 'New activity', categoryId: 'personal',
      startMinutes: 18 * 60, durationMinutes: 60, completed: false, actualMinutes: 0,
      recurring: 'none', linkedTopicId: null, reminder: 'none', ...a,
    };
    const n = { ...s, activities: [...s.activities, item] };
    saveState(n); return n;
  }),
  updateActivity: (id, p) => set((s) => {
    const n = { ...s, activities: s.activities.map((a) => (a.id === id ? { ...a, ...p } : a)) };
    saveState(n); return n;
  }),
  deleteActivity: (id) => set((s) => {
    const n = { ...s, activities: s.activities.filter((a) => a.id !== id) };
    saveState(n); return n;
  }),
  toggleActivityCompleted: (id) => set((s) => {
    const n = {
      ...s,
      activities: s.activities.map((a) => {
        if (a.id !== id) return a;
        const completed = !a.completed;
        return { ...a, completed, actualMinutes: completed ? a.durationMinutes : a.actualMinutes };
      }),
    };
    saveState(n); return n;
  }),

  saveDailyReview: (r) => set((s) => {
    const exists = s.dailyReviews.some((d) => d.date === r.date);
    const n = {
      ...s,
      dailyReviews: exists
        ? s.dailyReviews.map((d) => (d.date === r.date ? r : d))
        : [...s.dailyReviews, r],
    };
    saveState(n); return n;
  }),

  addPlannerSession: (ps) => set((s) => {
    const item: PlannerSession = {
      id: uid(), date: todayStr(), title: 'Study session', trackId: 'aiml', topicId: null,
      startMinutes: 21 * 60 + 30, durationMinutes: 45, priority: 'medium',
      completed: false, actualMinutes: 0, reminder: 'none', rescheduledFrom: null, ...ps,
    };
    const n = { ...s, plannerSessions: [...s.plannerSessions, item] };
    saveState(n); return n;
  }),
  updatePlannerSession: (id, p) => set((s) => {
    const n = { ...s, plannerSessions: s.plannerSessions.map((ps) => (ps.id === id ? { ...ps, ...p } : ps)) };
    saveState(n); return n;
  }),
  deletePlannerSession: (id) => set((s) => {
    const n = { ...s, plannerSessions: s.plannerSessions.filter((ps) => ps.id !== id) };
    saveState(n); return n;
  }),
  togglePlannerSessionCompleted: (id) => set((s) => {
    const n = {
      ...s,
      plannerSessions: s.plannerSessions.map((ps) => {
        if (ps.id !== id) return ps;
        const completed = !ps.completed;
        return { ...ps, completed, actualMinutes: completed ? ps.durationMinutes : ps.actualMinutes };
      }),
    };
    saveState(n); return n;
  }),

  addFocusSession: (f) => set((s) => {
    // Duplicate guard: an activity/session link records the session once
    const linkedActivityId = f.linkedActivityId ?? null;
    const linkedSessionId = f.linkedSessionId ?? null;
    if (linkedActivityId || linkedSessionId) {
      const exists = s.focusSessions.some((fs) =>
        (linkedActivityId && fs.linkedActivityId === linkedActivityId) ||
        (linkedSessionId && fs.linkedSessionId === linkedSessionId));
      if (exists) return s;
    }
    const n = { ...s, focusSessions: [...s.focusSessions, { ...f, linkedActivityId, linkedSessionId, id: uid() }] };
    saveState(n); return n;
  }),

  addUnscheduledTask: (t) => set((s) => {
    const item: UnscheduledTask = {
      id: uid(), title: 'New task', trackId: 'aiml', priority: 'medium',
      estimatedMinutes: 45, done: false, createdAt: new Date().toISOString(), ...t,
    };
    const n = { ...s, unscheduledTasks: [item, ...s.unscheduledTasks] };
    saveState(n); return n;
  }),
  updateUnscheduledTask: (id, p) => set((s) => {
    const n = {
      ...s,
      unscheduledTasks: s.unscheduledTasks.map((t) => (t.id === id ? { ...t, ...p } : t)),
    };
    saveState(n); return n;
  }),
  deleteUnscheduledTask: (id) => set((s) => {
    const n = { ...s, unscheduledTasks: s.unscheduledTasks.filter((t) => t.id !== id) };
    saveState(n); return n;
  }),
  toggleUnscheduledTask: (id) => set((s) => {
    const n = {
      ...s,
      unscheduledTasks: s.unscheduledTasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    };
    saveState(n); return n;
  }),
  scheduleUnscheduledTask: (taskId, date, startMinutes) => set((s) => {
    const task = s.unscheduledTasks.find((t) => t.id === taskId);
    if (!task) return s;
    const item: PlannerSession = {
      id: uid(), date, title: task.title, trackId: task.trackId, topicId: null,
      startMinutes, durationMinutes: task.estimatedMinutes, priority: task.priority,
      completed: false, actualMinutes: 0, reminder: 'none', rescheduledFrom: null,
    };
    const n = {
      ...s,
      plannerSessions: [...s.plannerSessions, item],
      unscheduledTasks: s.unscheduledTasks.filter((t) => t.id !== taskId),
    };
    saveState(n); return n;
  }),

  addNotification: (n) => set((s) => {
    const item: AppNotification = { ...n, id: uid(), read: false };
    const next = { ...s, notifications: [item, ...s.notifications].slice(0, 100) };
    saveState(next);
    return next;
  }),
  markNotificationRead: (id) => set((s) => {
    const n = {
      ...s,
      notifications: s.notifications.map((nt) => (nt.id === id ? { ...nt, read: true } : nt)),
    };
    saveState(n); return n;
  }),
  markAllNotificationsRead: () => set((s) => {
    const n = { ...s, notifications: s.notifications.map((nt) => ({ ...nt, read: true })) };
    saveState(n); return n;
  }),
  clearNotifications: () => set((s) => {
    const n = { ...s, notifications: [] };
    saveState(n); return n;
  }),

  updateRoadmapDay: (dayNumber, p) => set((s) => {
    const n = {
      ...s,
      roadmap: s.roadmap.map((d) => (d.dayNumber === dayNumber ? { ...d, ...p } : d)),
    };
    saveState(n); return n;
  }),
  toggleRoadmapTask: (dayNumber, taskId) => set((s) => {
    const n = {
      ...s,
      roadmap: s.roadmap.map((d) => {
        if (d.dayNumber !== dayNumber) return d;
        return {
          ...d,
          tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
        };
      }),
    };
    saveState(n); return n;
  }),
  addRoadmapDay: () => set((s) => {
    const nextNum = s.roadmap.length > 0 ? Math.max(...s.roadmap.map((d) => d.dayNumber)) + 1 : 1;
    const day: RoadmapDay = {
      dayNumber: nextNum, date: null, title: `Extra day ${nextNum}`,
      objectives: ['Set your objective for this day'],
      tasks: [{ id: uid(), label: 'New task', done: false }],
      skipped: false, exerciseResult: '', notes: '',
    };
    const n = { ...s, roadmap: [...s.roadmap, day] };
    saveState(n); return n;
  }),
  setRoadmapAnchor: (date) => set((s) => {
    const n = { ...s, roadmapAnchorDate: date };
    saveState(n); return n;
  }),
}));

export { todayStr };
