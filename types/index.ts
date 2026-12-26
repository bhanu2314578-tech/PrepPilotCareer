export type TrackId = 'aiml' | 'python' | 'fullstack';

export type Priority = 'high' | 'medium' | 'low';

export type MasteryLevel =
  | 'Not Started'
  | 'Beginner'
  | 'Learning'
  | 'Practicing'
  | 'Needs Revision'
  | 'Intermediate'
  | 'Advanced'
  | 'Interview Ready';

export interface Profile {
  displayName: string;
  role: string;
  company: string;
  education: string;
  graduationYear: number;
  cgpa: number;
  experienceYears: number;
  targetRole: string;
  studyStartTime: string; // "22:00"
  studyEndTime: string; // "23:59"
  workStartTime: string;
  workEndTime: string;
  dailyStudyTargetHours: number;
  weeklyStudyTargetHours: number;
  weekStartDay: 0 | 1; // 0 Sunday, 1 Monday
  timezone: string;
  timeFormat: 12 | 24;
  activeHours: {
    preset: 'early' | 'standard' | 'workday' | 'nightowl' | 'full' | 'custom';
    weekdayStart: number; // minutes from midnight
    weekdayEnd: number;
    weekendStart: number;
    weekendEnd: number;
  };
  notificationPreferences: {
    dailyRevisionReminder: boolean;
    mockInterviewReminders: boolean;
    dailyReviewPrompt: boolean;
    browserNotifications: boolean;
    sound: boolean;
    dailyStudyReminder: boolean;
    dailyStudyReminderTime: string; // HH:mm
  };
}

export interface TrackAllocation {
  trackId: TrackId;
  name: string;
  targetPercent: number;
}

export interface TopicResource {
  id: string;
  title: string;
  url: string;
}

export interface RevisionEntry {
  id: string;
  date: string; // yyyy-MM-dd
  note: string;
}

export interface Topic {
  id: string;
  trackId: TrackId;
  groupKey: string; // e.g. "A", "B"
  groupName: string; // e.g. "Python for ML"
  title: string;
  objective: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  prerequisites: string[]; // topic ids
  mastery: MasteryLevel;
  priority: Priority;
  deadline?: string | null;
  resources: TopicResource[];
  notes: string;
  confidence: number; // 1-5, self reported
  assessmentScore?: number | null; // 0-100, recorded result
  weak: boolean;
  checklist: string[]; // ordered labels
  checklistDone: boolean[];
  interviewQuestions: { question: string; answer: string }[];
  revisionHistory: RevisionEntry[];
  nextRevisionDate?: string | null;
  createdAt: string;
}

export interface CodingQuestion {
  id: string;
  track: 'Python' | 'DSA' | 'SQL' | 'JavaScript' | 'Machine Learning';
  title: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  url: string;
  statement: string;
  status: 'To Do' | 'Attempted' | 'Solved' | 'Needs Revision';
  attemptedDate?: string | null;
  timeSpentMinutes: number;
  notes: string;
  mistakes: string;
  confidence: number; // 1-5
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  summary: string;
  documentedFacts: string[]; // from resume/user context — never invented
  workspace: {
    problem: string;
    why: string;
    stack: string;
    architecture: string;
    dataFlow: string;
    responsibilities: string;
    challenges: string;
    decisions: string;
    testing: string;
    limitations: string;
    future: string;
  };
  claims: {
    id: string;
    claim: string;
    status: 'Unverified' | 'Evidence Collected' | 'Calculation Checked' | 'Ready to Explain';
    evidenceNote: string;
  }[];
  interviewQuestions: { question: string; answer: string }[];
}

export interface Interview {
  id: string;
  company: string;
  jobTitle: string;
  trackId: TrackId;
  jdUrl: string;
  date: string; // yyyy-MM-dd
  time: string; // HH:mm
  round:
    | 'Resume Screening'
    | 'Technical Round'
    | 'Coding Round'
    | 'Machine Learning / AI Round'
    | 'Project Discussion'
    | 'Managerial Round'
    | 'HR Round';
  type: 'Online' | 'Onsite' | 'Phone';
  prepStatus: 'Not Prepared' | 'Preparing' | 'Ready';
  prepCompletion: number; // 0-100
  topicsToRevise: string[];
  notes: string;
  postInterviewFeedback: string;
  linkedTopicIds: string[];
  linkedProjectIds: string[];
  createdAt: string;
}

export interface MockInterview {
  id: string;
  date: string;
  role: string;
  trackId: TrackId;
  category:
    | 'Python'
    | 'DSA'
    | 'Machine Learning'
    | 'NLP and GenAI'
    | 'Backend'
    | 'Full-Stack'
    | 'Project Explanation'
    | 'HR and Behavioural';
  questions: { question: string; quality: 'Poor' | 'Fair' | 'Good' | 'Excellent' }[];
  overallScore: number; // 0-10
  strengths: string;
  weaknesses: string;
  revisionTopics: string[];
  feedback: string;
  improvementTasks: string[];
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  category: string;
  tags: string[];
  content: string;
  pinned: boolean;
  weak: boolean;
  topicId?: string | null;
  resourceLinks: TopicResource[];
  createdAt: string;
  updatedAt: string;
}

export interface RevisionItem {
  id: string;
  topicTitle: string;
  reason: string;
  lastRevisedDate?: string | null;
  nextRevisionDate: string;
  mastery: MasteryLevel;
  done: boolean;
}

export type ActivityCategoryId =
  | 'work'
  | 'aiml'
  | 'python'
  | 'fullstack'
  | 'interview'
  | 'revision'
  | 'personal'
  | 'break';

export type ReminderOffset = 'none' | 'at_start' | '5' | '10' | '15' | '30';

export interface DayActivity {
  id: string;
  date: string; // yyyy-MM-dd
  title: string;
  description?: string;
  categoryId: ActivityCategoryId;
  startMinutes: number; // minutes from midnight
  durationMinutes: number;
  completed: boolean;
  actualMinutes: number; // recorded study time
  recurring?: 'none' | 'weekday' | 'weekend' | 'daily' | 'weekly';
  weekdays?: number[]; // for 'weekly': 0-6 (Sun-Sat)
  linkedTopicId?: string | null;
  reminder?: ReminderOffset;
  priority?: Priority;
}

export interface PlannerSession {
  id: string;
  date: string; // yyyy-MM-dd
  title: string;
  description?: string;
  trackId: TrackId;
  topicId?: string | null;
  startMinutes: number;
  durationMinutes: number;
  priority: Priority;
  completed: boolean;
  actualMinutes: number;
  reminder?: ReminderOffset;
  rescheduledFrom?: string | null; // yyyy-MM-dd when moved by scheduler
  categoryId?: ActivityCategoryId;
}

export interface UnscheduledTask {
  id: string;
  title: string;
  trackId: TrackId;
  priority: Priority;
  estimatedMinutes: number;
  done: boolean;
  createdAt: string;
}

export interface DailyReview {
  date: string;
  plannedSummary: string;
  completedSummary: string;
  missedSummary: string;
  learnedToday: string;
  difficultConcepts: string;
  reviseTomorrow: string;
}

export interface FocusSession {
  id: string;
  date: string;
  minutes: number;
  linkedTopicId?: string | null;
  label: string;
  linkedActivityId?: string | null;
  linkedSessionId?: string | null;
}

export interface RoadmapDay {
  dayNumber: number;
  date?: string | null;
  title: string;
  objectives: string[];
  tasks: { id: string; label: string; done: boolean }[];
  skipped: boolean;
  exerciseResult: string;
  notes: string;
}

export interface PlannerSession {
  id: string;
  date: string; // yyyy-MM-dd
  title: string;
  trackId: TrackId;
  topicId?: string | null;
  startMinutes: number;
  durationMinutes: number;
  priority: Priority;
  completed: boolean;
  actualMinutes: number;
}

export type NotificationKind =
  | 'upcoming_session'
  | 'interview'
  | 'mock_interview'
  | 'daily_study'
  | 'missed_session'
  | 'session_completed'
  | 'daily_review';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  date: string; // yyyy-MM-dd
  time: string; // HH:mm
  read: boolean;
  href?: string;
}

export interface AppState {
  version: number;
  profile: Profile;
  allocations: TrackAllocation[];
  topics: Topic[];
  codingQuestions: CodingQuestion[];
  projects: Project[];
  interviews: Interview[];
  mockInterviews: MockInterview[];
  notes: Note[];
  revisionItems: RevisionItem[];
  activities: DayActivity[];
  dailyReviews: DailyReview[];
  focusSessions: FocusSession[];
  roadmap: RoadmapDay[];
  roadmapAnchorDate: string; // yyyy-MM-dd day 1
  plannerSessions: PlannerSession[];
  unscheduledTasks: UnscheduledTask[];
  notifications: AppNotification[];
}
