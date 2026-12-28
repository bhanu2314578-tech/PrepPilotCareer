import type {
  AppState,
  Topic,
  TrackAllocation,
  Project,
  CodingQuestion,
  MockInterview,
  Interview,
  Note,
  RevisionItem,
  RoadmapDay,
  DayActivity,
  PlannerSession,
  FocusSession,
} from '@/types';

export const TRACK_GROUPS: Record<string, { key: string; name: string; topics: string[] }[]> = {
  aiml: [
    { key: 'A', name: 'Python for ML', topics: ['Python for ML setup', 'NumPy essentials', 'Pandas workflows'] },
    { key: 'B', name: 'Mathematics and Statistics', topics: ['Linear algebra basics', 'Descriptive statistics', 'Probability fundamentals'] },
    { key: 'C', name: 'Data preprocessing', topics: ['Missing values and duplicates', 'Encoding categorical data', 'Feature scaling'] },
    { key: 'D', name: 'Machine Learning algorithms', topics: ['Linear Regression', 'Logistic Regression', 'Decision Trees', 'Random Forest', 'K-Means clustering'] },
    { key: 'E', name: 'Model evaluation', topics: ['Train-test split', 'MAE, MSE, RMSE and R²', 'Accuracy, precision and recall'] },
    { key: 'F', name: 'NLP', topics: ['Text cleaning and tokenization', 'TF-IDF', 'Word2Vec'] },
    { key: 'G', name: 'Embeddings and Transformers', topics: ['Sentence embeddings and cosine similarity', 'Transformers architecture', 'BERT and fine-tuning'] },
    { key: 'H', name: 'Generative AI', topics: ['LLMs and prompting', 'Prompt engineering patterns'] },
    { key: 'I', name: 'RAG', topics: ['RAG architecture', 'Building a document QA prototype'] },
    { key: 'J', name: 'Model deployment', topics: ['Serving models with Flask', 'Inference pipeline optimization'] },
  ],
  python: [
    { key: 'A', name: 'Python basics', topics: ['Variables and data types', 'Conditions and loops', 'Strings and lists', 'Tuples, sets and dictionaries'] },
    { key: 'B', name: 'Data structures', topics: ['Lists and comprehensions', 'Dictionaries in depth'] },
    { key: 'C', name: 'Functions and recursion', topics: ['Functions and arguments', 'Recursion basics'] },
    { key: 'D', name: 'OOP', topics: ['Classes and objects', 'Inheritance'] },
    { key: 'E', name: 'File handling and exceptions', topics: ['Exception handling', 'File handling'] },
    { key: 'F', name: 'DSA fundamentals', topics: ['Arrays and strings problems', 'Searching and sorting'] },
    { key: 'G', name: 'APIs', topics: ['HTTP and REST concepts', 'Consuming APIs in Python'] },
    { key: 'H', name: 'Flask', topics: ['Flask fundamentals'] },
    { key: 'I', name: 'OAuth 2.0', topics: ['OAuth 2.0 flow'] },
    { key: 'J', name: 'Databases', topics: ['SQL basics', 'MongoDB basics'] },
    { key: 'K', name: 'Automation', topics: ['Practical automation scripts'] },
    { key: 'L', name: 'Concurrency fundamentals', topics: ['Threading and multiprocessing basics'] },
  ],
  fullstack: [
    { key: 'A', name: 'JavaScript', topics: ['JavaScript fundamentals'] },
    { key: 'B', name: 'TypeScript', topics: ['TypeScript basics'] },
    { key: 'C', name: 'HTML and CSS', topics: ['HTML and CSS essentials'] },
    { key: 'D', name: 'React fundamentals', topics: ['Components and props', 'State and events'] },
    { key: 'E', name: 'React Hooks', topics: ['useState and useEffect', 'useRef, useMemo and useCallback'] },
    { key: 'F', name: 'Next.js', topics: ['Next.js App Router basics'] },
    { key: 'G', name: 'REST APIs', topics: ['REST API integration'] },
    { key: 'H', name: 'State management', topics: ['Zustand state management'] },
    { key: 'I', name: 'Databases', topics: ['Database integration basics'] },
    { key: 'J', name: 'Git and GitHub', topics: ['Git and GitHub workflow'] },
    { key: 'K', name: 'Deployment', topics: ['Deployment fundamentals'] },
  ],
};

export const LEARNING_CHECKLIST = [
  'Understand the concept',
  'Read or review the explanation',
  'Study the practical example',
  'Complete the guided exercise',
  'Attempt the independent exercise',
  'Answer interview questions',
  'Record mistakes',
  'Complete the revision',
];

export function buildSeedTopics(): Topic[] {
  const now = new Date().toISOString();
  const topics: Topic[] = [];
  let counter = 0;
  for (const trackId of ['aiml', 'python', 'fullstack'] as const) {
    for (const group of TRACK_GROUPS[trackId]) {
      for (const title of group.topics) {
        counter++;
        const first = topics.length === 0;
        topics.push({
          id: `topic-${counter}`,
          trackId,
          groupKey: group.key,
          groupName: group.name,
          title,
          objective: `Build a working understanding of ${title} and be able to explain it in an interview.`,
          difficulty: 'Beginner',
          prerequisites: [],
          mastery: first ? 'Intermediate' : 'Not Started',
          priority: first ? 'high' : 'medium',
          deadline: null,
          resources: [],
          notes: '',
          confidence: first ? 3 : 1,
          assessmentScore: null,
          weak: false,
          checklist: [...LEARNING_CHECKLIST],
          checklistDone: LEARNING_CHECKLIST.map(() => false),
          interviewQuestions: [
            { question: `Explain ${title} in simple terms.`, answer: '' },
            { question: `Where have you used ${title} in a project?`, answer: '' },
          ],
          revisionHistory: [],
          nextRevisionDate: null,
          createdAt: now,
        });
      }
    }
  }
  return topics;
}

export function buildSeedProjects(): Project[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'project-cost-estimation',
      name: 'AI-Powered Cost Estimation Agent',
      summary:
        'Extracts information from RFQs, BOQs and emails, then predicts cost and profitability to generate costing sheets.',
      documentedFacts: [
        'RFQ, BOQ and email information extraction',
        'NLP and OCR-based extraction',
        'Transformer-based parsing',
        'Regression and ensemble learning models',
        'Cost and profitability prediction',
        'Costing-sheet generation',
        'Gmail OAuth 2.0 integration',
        'Inference pipeline optimization',
      ],
      workspace: {
        problem: '',
        why: '',
        stack: '',
        architecture: '',
        dataFlow: '',
        responsibilities: '',
        challenges: '',
        decisions: '',
        testing: '',
        limitations: '',
        future: '',
      },
      claims: [
        { id: 'c1', claim: 'Approximately 85–90% accuracy', status: 'Unverified', evidenceNote: '' },
        { id: 'c2', claim: '40% lower manual effort', status: 'Unverified', evidenceNote: '' },
        { id: 'c3', claim: '20% pricing-accuracy improvement', status: 'Unverified', evidenceNote: '' },
        { id: 'c4', claim: '60% reduction in manual email handling', status: 'Unverified', evidenceNote: '' },
        { id: 'c5', claim: '30% lower latency', status: 'Unverified', evidenceNote: '' },
      ],
      interviewQuestions: [
        { question: 'Walk me through the end-to-end workflow of the cost estimation agent.', answer: '' },
        { question: 'How did the transformer-based parsing work in your pipeline?', answer: '' },
        { question: 'How did you measure accuracy, and what was the baseline?', answer: '' },
        { question: 'What were the most common failure cases?', answer: '' },
        { question: 'What was your personal contribution versus the team?', answer: '' },
      ],
    },
    {
      id: 'project-roadmap-generator',
      name: 'AI-Powered Learning Roadmap Generator',
      summary:
        'Generates personalized learning roadmaps using an LLM, with a Flask backend and React frontend.',
      documentedFacts: [
        'Groq API',
        'Llama 3.1',
        'Prompt engineering',
        'Flask backend',
        'React/Tailwind/Vite frontend',
        'External learning resource aggregation',
        'Asynchronous processing',
      ],
      workspace: {
        problem: '', why: '', stack: '', architecture: '', dataFlow: '', responsibilities: '',
        challenges: '', decisions: '', testing: '', limitations: '', future: '',
      },
      claims: [],
      interviewQuestions: [
        { question: 'How did you design the prompts for Llama 3.1?', answer: '' },
        { question: 'How did you handle asynchronous LLM responses in Flask?', answer: '' },
        { question: 'How did you aggregate and rank external learning resources?', answer: '' },
        { question: 'What would you change if the Groq API were unavailable?', answer: '' },
      ],
    },
    {
      id: 'project-requirements-detection',
      name: 'Redundant Requirements Detection System',
      summary:
        'NLP research project that detects redundant software requirements using embeddings and similarity.',
      documentedFacts: [
        'NLP-based research project',
        'TF-IDF',
        'Word2Vec',
        'Doc2Vec',
        'Sentence-BERT',
        'MiniLM embeddings',
        'Cosine similarity',
        'Flask application',
        'More than 670 software requirements in the project description',
      ],
      workspace: {
        problem: '', why: '', stack: '', architecture: '', dataFlow: '', responsibilities: '',
        challenges: '', decisions: '', testing: '', limitations: '', future: '',
      },
      claims: [],
      interviewQuestions: [
        { question: 'Why compare TF-IDF, Word2Vec and Sentence-BERT for this problem?', answer: '' },
        { question: 'How did you decide a pair of requirements was redundant?', answer: '' },
        { question: 'How did MiniLM perform compared with Sentence-BERT?', answer: '' },
      ],
    },
    {
      id: 'project-agrotech',
      name: 'Agrotech Platform',
      summary: 'A platform for farmland listings, produce browsing and cart functionality built with Flask and MongoDB.',
      documentedFacts: [
        'Flask',
        'MongoDB',
        'Farmland listings',
        'Image uploads',
        'Location features',
        'Folium maps',
        'Produce browsing',
        'Cart functionality',
      ],
      workspace: {
        problem: '', why: '', stack: '', architecture: '', dataFlow: '', responsibilities: '',
        challenges: '', decisions: '', testing: '', limitations: '', future: '',
      },
      claims: [],
      interviewQuestions: [
        { question: 'Why did you choose MongoDB for Agrotech?', answer: '' },
        { question: 'How were image uploads handled end to end?', answer: '' },
        { question: 'How did you integrate Folium maps with farm locations?', answer: '' },
      ],
    },
  ];
}

export function buildSeedCoding(): CodingQuestion[] {
  const now = new Date().toISOString();
  const q = (
    id: string, track: CodingQuestion['track'], title: string, topic: string,
    difficulty: CodingQuestion['difficulty'], status: CodingQuestion['status'],
    timeSpentMinutes = 0, confidence = 1
  ): CodingQuestion => ({
    id, track, title, topic, difficulty, status, url: '', statement: '',
    attemptedDate: status === 'To Do' ? null : new Date().toISOString().slice(0, 10),
    timeSpentMinutes, notes: '', mistakes: '', confidence, createdAt: now,
  });
  return [
    q('cq-1', 'Python', 'Reverse a string without slicing', 'Strings', 'Easy', 'Solved', 15, 4),
    q('cq-2', 'Python', 'Fibonacci with memoization', 'Recursion', 'Medium', 'Solved', 25, 4),
    q('cq-3', 'Python', 'Count word frequency in a sentence', 'Dictionaries', 'Easy', 'Attempted', 20, 2),
    q('cq-4', 'DSA', 'Two Sum', 'Arrays', 'Easy', 'Solved', 18, 4),
    q('cq-5', 'DSA', 'Valid parentheses', 'Stacks', 'Easy', 'Needs Revision', 30, 2),
    q('cq-6', 'DSA', 'Binary search on rotated array', 'Searching', 'Medium', 'To Do'),
    q('cq-7', 'SQL', 'Second highest salary', 'Aggregations', 'Medium', 'Attempted', 22, 2),
    q('cq-8', 'SQL', 'Join employees with departments', 'Joins', 'Easy', 'To Do'),
    q('cq-9', 'JavaScript', 'Debounce implementation', 'Closures', 'Medium', 'To Do'),
    q('cq-10', 'Machine Learning', 'Implement linear regression from scratch', 'Regression', 'Hard', 'To Do'),
    q('cq-11', 'Machine Learning', 'Compute TF-IDF for a small corpus', 'NLP', 'Medium', 'Attempted', 35, 2),
  ];
}

export function buildSeedRoadmap(): RoadmapDay[] {
  const d = (day: number, title: string, objectives: string[], tasks: string[]): RoadmapDay => ({
    dayNumber: day,
    date: null,
    title,
    objectives,
    tasks: tasks.map((label, i) => ({ id: `r${day}-t${i}`, label, done: false })),
    skipped: false,
    exerciseResult: '',
    notes: '',
  });
  return [
    d(1, 'Python fundamentals — variables, data types and operators',
      ['Understand variables, data types and operators', 'Write and run basic Python programs'],
      ['Learn: variables, data types and operators', 'Practice: 15 basic Python programs']),
    d(2, 'Conditions and loops',
      ['Use if/else and loops confidently', 'Solve number and pattern problems'],
      ['Learn: conditions and loops', 'Practice: number and pattern problems']),
    d(3, 'Strings and lists',
      ['Manipulate strings and lists', 'Practise string manipulation problems'],
      ['Learn: strings and lists', 'Practice: string manipulation']),
    d(4, 'Tuples, sets and dictionaries',
      ['Choose the right collection', 'Complete dictionary-based problems'],
      ['Learn: tuples, sets and dictionaries', 'Practice: dictionary-based problems']),
    d(5, 'Functions, arguments and recursion',
      ['Write reusable functions', 'Understand recursion'],
      ['Learn: functions, arguments, recursion', 'Build: reusable utility functions']),
    d(6, 'OOP — classes, objects and inheritance',
      ['Model problems with classes', 'Use inheritance'],
      ['Learn: classes, objects, inheritance', 'Build: employee-management class']),
    d(7, 'Revision and mock interview',
      ['Consolidate week 1', 'Test yourself'],
      ['Revise: week 1 Python', 'Attempt: ~20 Python questions (mock interview)']),
    d(8, 'Introduction to ML',
      ['Understand supervised vs unsupervised learning', 'Know where ML fits'],
      ['Learn: ML types and terminology', 'Exercise: classify example problems as supervised/unsupervised']),
    d(9, 'NumPy and Pandas',
      ['Load, clean and explore datasets', 'Use core NumPy and Pandas operations'],
      ['Learn: NumPy and Pandas', 'Practice: load, clean and explore a dataset']),
    d(10, 'Data preprocessing',
      ['Handle missing values and duplicates', 'Encode categorical data'],
      ['Learn: preprocessing techniques', 'Practice: clean a raw dataset']),
    d(11, 'Linear and Logistic Regression',
      ['Train your first models', 'Understand regression vs classification'],
      ['Learn: linear and logistic regression', 'Train: initial models on sample data']),
    d(12, 'Decision Trees and Random Forest',
      ['Train tree-based models', 'Compare model performance'],
      ['Learn: decision trees and random forest', 'Train and compare: models on a dataset']),
    d(13, 'Train-test split and evaluation',
      ['Evaluate models properly', 'Know MAE, MSE, RMSE, R², accuracy'],
      ['Learn: train-test split and metrics', 'Practice: evaluate models with MAE, MSE, RMSE, R², accuracy']),
    d(14, 'End-to-end ML mini-project',
      ['Ship a small project end to end', 'Practice: price prediction'],
      ['Build: price prediction mini-project', 'Document: approach and results']),
    d(15, 'Supervised vs unsupervised deep dive',
      ['Understand classification and clustering', 'Know when to use what'],
      ['Learn: classification and clustering', 'Exercise: pick algorithm for scenarios']),
    d(16, 'NLP fundamentals',
      ['Clean and tokenize text', 'Understand NLP preprocessing'],
      ['Learn: text cleaning and tokenization', 'Practice: clean a text corpus']),
    d(17, 'TF-IDF and Word2Vec',
      ['Convert text to vectors', 'Implement text similarity'],
      ['Learn: TF-IDF and Word2Vec', 'Implement: text similarity']),
    d(18, 'Embeddings and cosine similarity',
      ['Use sentence embeddings', 'Compare documents'],
      ['Learn: embeddings and cosine similarity', 'Compare: two text documents']),
    d(19, 'Transformers and BERT',
      ['Understand the architecture', 'Know the use cases'],
      ['Learn: transformers and BERT', 'Exercise: map BERT use cases']),
    d(20, 'LLMs, prompts and APIs',
      ['Call an LLM API', 'Write effective prompts'],
      ['Learn: LLMs, prompting, APIs', 'Build: small LLM API application']),
    d(21, 'RAG fundamentals',
      ['Understand retrieval-augmented generation', 'Build a prototype'],
      ['Learn: RAG architecture', 'Build: basic document QA prototype']),
    d(22, 'Flask fundamentals',
      ['Build a basic Flask app', 'Understand routing and views'],
      ['Learn: Flask fundamentals', 'Build: basic Flask application']),
    d(23, 'REST APIs and HTTP methods',
      ['Design CRUD endpoints', 'Understand HTTP semantics'],
      ['Learn: REST and HTTP methods', 'Create: CRUD endpoints']),
    d(24, 'SQL and MongoDB basics',
      ['Practise CRUD in SQL and MongoDB', 'Know when to use which'],
      ['Learn: SQL and MongoDB basics', 'Practice: CRUD operations in both']),
    d(25, 'OAuth, authentication and APIs',
      ['Understand OAuth 2.0', 'Implement an authentication workflow'],
      ['Learn: OAuth 2.0 and auth flows', 'Implement: authentication workflow']),
    d(26, 'JavaScript and TypeScript',
      ['Write basic JS/TS exercises', 'Understand typing'],
      ['Learn: JavaScript and TypeScript basics', 'Complete: basic coding exercises']),
    d(27, 'React fundamentals and Hooks',
      ['Build with components and hooks', 'Manage state'],
      ['Learn: React and Hooks', 'Build: small React application']),
    d(28, 'Next.js and API integration',
      ['Connect frontend to backend', 'Understand Next.js basics'],
      ['Learn: Next.js and API integration', 'Build: connected frontend and backend']),
    d(29, 'Resume project deep dive',
      ['Explain the AI-powered Cost Estimation Agent confidently', 'Verify resume claims'],
      ['Deep dive: AI-Powered Cost Estimation Agent', 'Prepare: architecture, data flow, metrics']),
    d(30, 'Technical mock interview',
      ['Test everything from 4 weeks', 'Identify gaps to revise'],
      ['Mock interview: Python, ML, NLP and projects', 'Log: gaps and revision items']),
  ];
}

export function buildSeedActivities(): DayActivity[] {
  const today = new Date().toISOString().slice(0, 10);
  const a = (id: string, title: string, categoryId: DayActivity['categoryId'],
    start: number, dur: number, recurring: DayActivity['recurring']): DayActivity => ({
    id, date: today, title, categoryId, startMinutes: start, durationMinutes: dur,
    completed: false, actualMinutes: 0, recurring, linkedTopicId: null, reminder: 'none',
  });
  return [
    a('act-1', 'Professional work', 'work', 10 * 60, 9 * 60, 'weekday'),
    a('act-2', 'Personal time, dinner and rest', 'personal', 19 * 60, 150, 'weekday'),
    a('act-3', 'Concept learning', 'aiml', 21 * 60 + 30, 45, 'weekday'),
    a('act-4', 'Hands-on coding and implementation', 'python', 22 * 60 + 15, 60, 'weekday'),
    a('act-5', 'Interview questions and verbal explanations', 'interview', 23 * 60 + 15, 30, 'weekday'),
    a('act-6', 'Revision and mistake log', 'revision', 23 * 60 + 45, 15, 'weekday'),
  ];
}

export function buildSeedPlannerSessions(): PlannerSession[] {
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const t1 = new Date(today); t1.setDate(t1.getDate() + 1);
  const t2 = new Date(today); t2.setDate(t2.getDate() + 2);
  return [
    { id: 'ps-1', date: fmt(today), title: 'Python functions deep dive', trackId: 'python', topicId: null, startMinutes: 21 * 60 + 30, durationMinutes: 45, priority: 'high', completed: false, actualMinutes: 0 },
    { id: 'ps-2', date: fmt(t1), title: 'NumPy and Pandas practice', trackId: 'aiml', topicId: null, startMinutes: 21 * 60 + 30, durationMinutes: 60, priority: 'high', completed: false, actualMinutes: 0 },
    { id: 'ps-3', date: fmt(t2), title: 'React hooks exercises', trackId: 'fullstack', topicId: null, startMinutes: 22 * 60 + 15, durationMinutes: 45, priority: 'medium', completed: false, actualMinutes: 0 },
  ];
}

export function buildSeedMockInterviews(): MockInterview[] {
  const now = new Date().toISOString();
  const past = (daysAgo: number) => {
    const d = new Date(); d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };
  return [
    {
      id: 'mi-1', date: past(21), role: 'Python Developer', trackId: 'python', category: 'Python',
      questions: [
        { question: 'Explain list comprehensions.', quality: 'Good' },
        { question: 'Difference between tuple and list?', quality: 'Excellent' },
        { question: 'How does memory management work in Python?', quality: 'Poor' },
      ],
      overallScore: 5.5, strengths: 'Core syntax, data structures',
      weaknesses: 'Internals, memory model', revisionTopics: ['Python memory model'],
      feedback: 'Good basics, need depth on internals.', improvementTasks: ['Read about Python memory management'],
      createdAt: now,
    },
    {
      id: 'mi-2', date: past(10), role: 'AI/ML Engineer', trackId: 'aiml', category: 'Machine Learning',
      questions: [
        { question: 'Explain bias-variance tradeoff.', quality: 'Fair' },
        { question: 'When would you use random forest over decision tree?', quality: 'Good' },
        { question: 'How do you handle imbalanced data?', quality: 'Fair' },
      ],
      overallScore: 6, strengths: 'Algorithm intuition', weaknesses: 'Evaluation metrics depth',
      revisionTopics: ['Precision, recall, F1'], feedback: 'Improving, practise metrics.',
      improvementTasks: ['Implement precision/recall by hand'], createdAt: now,
    },
    {
      id: 'mi-3', date: past(3), role: 'AI/ML Engineer', trackId: 'aiml', category: 'NLP and GenAI',
      questions: [
        { question: 'Explain TF-IDF vs Word2Vec.', quality: 'Good' },
        { question: 'What is retrieval-augmented generation?', quality: 'Fair' },
      ],
      overallScore: 6.5, strengths: 'Classical NLP', weaknesses: 'RAG internals',
      revisionTopics: ['RAG architecture'], feedback: 'Solid progress on NLP.',
      improvementTasks: ['Build a RAG prototype'], createdAt: now,
    },
  ];
}

export function buildSeedInterviews(): Interview[] {
  const now = new Date().toISOString();
  const upcoming = new Date(); upcoming.setDate(upcoming.getDate() + 12);
  return [
    {
      id: 'int-1', company: 'Example Cloud Pvt Ltd', jobTitle: 'AI/ML Engineer',
      trackId: 'aiml', jdUrl: '', date: upcoming.toISOString().slice(0, 10), time: '10:00',
      round: 'Technical Round', type: 'Online', prepStatus: 'Preparing', prepCompletion: 40,
      topicsToRevise: ['Regression', 'Transformers architecture', 'RAG architecture'],
      notes: 'Demo data — sample upcoming technical round.',
      postInterviewFeedback: '', linkedTopicIds: [], linkedProjectIds: ['project-cost-estimation'],
      createdAt: now,
    },
  ];
}

export function buildSeedNotes(): Note[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'note-1', title: 'Python comprehension patterns', category: 'Python',
      tags: ['python', 'patterns'], pinned: true, weak: false, topicId: null,
      content: 'List comprehension: [expr for item in iterable if cond].\nDict comprehension: {k: v for item in iterable}.\nDemo note — edit or delete freely.',
      resourceLinks: [], createdAt: now, updatedAt: now,
    },
    {
      id: 'note-2', title: 'When to use TF-IDF vs embeddings', category: 'AI/ML',
      tags: ['nlp', 'embeddings'], pinned: false, weak: true, topicId: null,
      content: 'TF-IDF: sparse, keyword-level, fast, good for keyword search.\nEmbeddings: dense, capture meaning, good for semantic similarity.\nDemo note — edit or delete freely.',
      resourceLinks: [], createdAt: now, updatedAt: now,
    },
  ];
}

export function buildSeedRevision(): RevisionItem[] {
  const fmt = (days: number) => {
    const d = new Date(); d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };
  return [
    { id: 'rev-1', topicTitle: 'Valid parentheses (stack pattern)', reason: 'Solved with difficulty, forgot stack pattern mid-way', lastRevisedDate: null, nextRevisionDate: fmt(1), mastery: 'Needs Revision', done: false },
    { id: 'rev-2', topicTitle: 'Precision, recall and F1', reason: 'Weak in mock interview', lastRevisedDate: null, nextRevisionDate: fmt(2), mastery: 'Beginner', done: false },
  ];
}

export function buildSeedFocusSessions(): FocusSession[] {
  const sessions: FocusSession[] = [];
  for (let daysAgo = 6; daysAgo >= 1; daysAgo--) {
    const d = new Date(); d.setDate(d.getDate() - daysAgo);
    const date = d.toISOString().slice(0, 10);
    const count = daysAgo % 3 === 0 ? 1 : 2;
    for (let i = 0; i < count; i++) {
      sessions.push({
        id: `fs-${daysAgo}-${i}`, date, minutes: 25,
        linkedTopicId: null, label: 'Focus session',
      });
    }
  }
  return sessions;
}

export const SEED_ALLOCATIONS: TrackAllocation[] = [
  { trackId: 'aiml', name: 'AI/ML Engineer', targetPercent: 50 },
  { trackId: 'python', name: 'Python Developer / AI Automation', targetPercent: 30 },
  { trackId: 'fullstack', name: 'Full-Stack Developer', targetPercent: 20 },
];

export function buildSeedState(): AppState {
  return {
    version: 1,
    profile: {
      displayName: 'Engineer',
      role: 'Associate Software Engineer',
      company: 'Bhatia Brothers FZE, Mumbai',
      education: 'B.Tech in Computer Science Engineering',
      graduationYear: 2024,
      cgpa: 8.07,
      experienceYears: 1,
      targetRole: 'AI/ML Engineer',
      studyStartTime: '21:30',
      studyEndTime: '23:59',
      workStartTime: '10:00',
      workEndTime: '19:00',
      dailyStudyTargetHours: 2.5,
      weeklyStudyTargetHours: 15,
      weekStartDay: 1,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      timeFormat: 12,
      activeHours: {
        preset: 'standard',
        weekdayStart: 6 * 60,
        weekdayEnd: 23 * 60,
        weekendStart: 8 * 60,
        weekendEnd: 23 * 60,
      },
      notificationPreferences: {
        dailyRevisionReminder: true,
        mockInterviewReminders: true,
        dailyReviewPrompt: true,
        browserNotifications: false,
        sound: true,
        dailyStudyReminder: true,
        dailyStudyReminderTime: '21:30',
      },
    },
    allocations: SEED_ALLOCATIONS,
    topics: buildSeedTopics(),
    codingQuestions: buildSeedCoding(),
    projects: buildSeedProjects(),
    interviews: buildSeedInterviews(),
    mockInterviews: buildSeedMockInterviews(),
    notes: buildSeedNotes(),
    revisionItems: buildSeedRevision(),
    activities: buildSeedActivities(),
    dailyReviews: [],
    focusSessions: buildSeedFocusSessions(),
    roadmap: buildSeedRoadmap(),
    roadmapAnchorDate: new Date().toISOString().slice(0, 10),
    plannerSessions: buildSeedPlannerSessions(),
    unscheduledTasks: [
      { id: 'ut-1', title: 'Practise 3 SQL join problems', trackId: 'python', priority: 'medium', estimatedMinutes: 45, done: false, createdAt: new Date().toISOString() },
      { id: 'ut-2', title: 'Read RAG architecture notes', trackId: 'aiml', priority: 'high', estimatedMinutes: 30, done: false, createdAt: new Date().toISOString() },
    ],
    notifications: [],
  };
}
