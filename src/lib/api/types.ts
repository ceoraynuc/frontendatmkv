// src/lib/api/types.ts
// Shapes returned by the Express API (backendatmkv). Keep in sync with the
// route handlers there; the OpenAPI list is at GET /api/docs.

export type Role = "student" | "volunteer" | "admin";

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ── Users ──
export interface NotificationPrefs {
  email: boolean;
  newLecture: boolean;
  newQuiz: boolean;
  announcements: boolean;
  questionAnswered: boolean;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "active" | "blocked";
  grade: string | null;
  phone: string | null;
  city: string | null;
  bio: string | null;
  avatarUrl: string | null;
  enrolledSubjects: string[];
  assignedVolunteer: string | null;
  streak: { current: number; longest: number };
  notificationPrefs: NotificationPrefs | null;
  lastActiveAt: string | null;
  joinedAt: string | null;
}

export interface AdminUser extends Profile {
  assignedVolunteerName: string | null;
}

export interface ProfileUpdate {
  name?: string;
  grade?: string;
  phone?: string;
  city?: string;
  bio?: string;
  enrolledSubjects?: string[];
  notificationPrefs?: Partial<NotificationPrefs>;
}

// ── Subjects & chapters ──
export interface Subject {
  id: string;
  name: string;
  slug: string;
  description: string;
  grade: string;
  thumbnailUrl: string | null;
  order: number;
}

export interface SubjectListItem extends Subject {
  chapterCount: number;
  videoCount: number;
  completedChapters: number;
  percent: number;
}

export interface ChapterListItem {
  id: string;
  title: string;
  description: string;
  order: number;
  videoCount: number;
  durationSeconds: number;
  quizCount: number;
  completed: boolean;
}

export interface SubjectDetail extends Subject {
  chapters: ChapterListItem[];
  completedChapters: number;
  percent: number;
}

export type ContentType = "pdf-note" | "image-note" | "summary" | "past-paper" | "guess-paper";

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  "pdf-note": "PDF notes",
  "image-note": "Image notes",
  summary: "Book summary",
  "past-paper": "Past paper",
  "guess-paper": "Guess paper",
};

export interface ChapterContent {
  id: string;
  title: string;
  description: string;
  type: ContentType;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface Video {
  id: string;
  title: string;
  youtubeId: string;
  durationSeconds: number | null;
}

export interface ChapterQuizLink {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  maxAttempts: number;
  dueDate: string | null;
  questionCount: number;
}

export interface ChapterNeighbour {
  id: string;
  order: number;
  title: string;
}

export interface ChapterDetail {
  subject: Subject;
  chapter: { id: string; title: string; description: string; order: number; completed: boolean };
  notes: ChapterContent[];
  summaries: ChapterContent[];
  papers: ChapterContent[];
  videos: Video[];
  quizzes: ChapterQuizLink[];
  assignments: unknown[];
  previousChapter: ChapterNeighbour | null;
  nextChapter: ChapterNeighbour | null;
}

// ── Quizzes ──
export type QuestionType = "mcq" | "true-false" | "short-answer";

export interface QuizSummary {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  subjectName: string;
  chapterId: string | null;
  durationMinutes: number;
  maxAttempts: number;
  availableFrom: string | null;
  dueDate: string | null;
  questionCount: number;
  attemptsUsed: number;
  bestPercent: number | null;
  lastAttemptAt: string | null;
  canAttempt: boolean;
}

export interface QuizLists {
  available: QuizSummary[];
  upcoming: QuizSummary[];
  completed: QuizSummary[];
}

export interface PublicQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options: string[];
  points: number;
}

export interface QuizForStudent {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  chapterId: string | null;
  durationMinutes: number;
  maxAttempts: number;
  availableFrom: string | null;
  dueDate: string | null;
  questionCount: number;
  questions: PublicQuestion[];
  attemptsUsed: number;
  canAttempt: boolean;
  openAttempt: { attemptId: string; startedAt: string } | null;
}

export interface StartedAttempt {
  attemptId: string;
  startedAt: string;
  durationMinutes: number;
}

export interface AnswerInput {
  questionId: string;
  selectedIndex?: number | null;
  text?: string | null;
}

export interface QuizResult {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  attemptNumber: number;
  score: number;
  maxScore: number;
  percent: number;
  submittedAt: string;
  timedOut: boolean;
  canRetry: boolean;
  attemptsUsed: number;
  maxAttempts: number;
  showAnswers: boolean;
  questions: {
    id: string;
    type: QuestionType;
    prompt: string;
    options: string[];
    selectedIndex: number | null;
    text: string | null;
    isCorrect: boolean;
    correctIndex?: number | null;
    acceptedAnswers?: string[];
    explanation?: string | null;
  }[];
}

export interface QuizHistoryItem {
  attemptId: string;
  quizId: string | null;
  quizTitle: string;
  subjectName: string;
  attemptNumber: number;
  score: number;
  maxScore: number;
  percent: number;
  timedOut: boolean;
  submittedAt: string;
}

// ── Progress & dashboard ──
export interface SubjectProgress {
  subjectId: string;
  name: string;
  done: number;
  total: number;
  percent: number;
}

export interface QuizScore {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  score: number;
  maxScore: number;
  percent: number;
  submittedAt: string;
}

export interface Progress {
  subjects: SubjectProgress[];
  completedChapters: { chapterId: string; subjectId: string; completedAt: string }[];
  quizScores: QuizScore[];
  streak: { current: number; longest: number; lastActiveDay: string | null };
  timeSpent: { totalSeconds: number; last7DaysSeconds: number };
  history: { day: string; seconds: number }[];
  lastActivityAt: string | null;
  lastChapterId: string | null;
  summary: {
    overallPercent: number;
    chaptersCompleted: number;
    chaptersTotal: number;
    quizzesTaken: number;
    averageScore: number | null;
  };
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: "all" | Role;
  subjectId: string | null;
  subjectName: string | null;
  publishAt: string;
  expiresAt: string | null;
}

export interface StudentDashboard {
  user: Profile | null;
  subjects: SubjectProgress[];
  overallProgress: Progress["summary"];
  streak: Progress["streak"];
  timeSpent: Progress["timeSpent"];
  continueChapter: {
    chapterId: string;
    title: string;
    order: number;
    subjectId: string | null;
    subjectName: string;
  } | null;
  recentActivity: { day: string; seconds: number }[];
  upcomingQuizzes: QuizSummary[];
  recentScores: QuizScore[];
  announcements: Announcement[];
  unreadNotifications: number;
}

// ── Downloads / uploads ──
export interface Resource {
  id: string;
  title: string;
  description: string;
  type: ContentType;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
  subjectId: string | null;
  subjectName: string | null;
  chapterId: string | null;
  chapterTitle: string | null;
  uploadedBy: string | null;
  uploaderName: string | null;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  downloads: number;
  createdAt: string;
}

export interface DownloadLink {
  url: string;
  expiresIn: number;
  mimeType: string;
  title: string;
}

// ── Notifications ──
export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

// ── Questions ──
export interface QuestionThread {
  id: string;
  title: string;
  body: string;
  status: "open" | "answered" | "closed";
  studentId: string;
  studentName: string | null;
  volunteerId: string | null;
  volunteerName: string | null;
  subjectId: string | null;
  subjectName: string | null;
  chapterId: string | null;
  replies: { id: string; authorId: string; authorRole: Role; body: string; createdAt: string }[];
  replyCount: number;
  createdAt: string;
  updatedAt: string;
}

// ── Volunteer ──
export interface VolunteerDashboard {
  uploads: { pending: number; rejected: number; approved: number };
  unansweredQuestions: number;
  assignedStudents: number;
  quizzes: number;
  recentQuestions: { id: string; title: string; studentName: string | null; updatedAt: string }[];
}

export interface AssignedStudent {
  id: string;
  name: string;
  email: string;
  grade: string | null;
  streak: number;
  chaptersCompleted: number;
  totalSeconds: number;
  quizzesTaken: number;
  averageScore: number | null;
  lastActiveAt: string | null;
}

export interface EditorQuestion {
  _id?: string;
  type: QuestionType;
  prompt: string;
  options: string[];
  correctIndex?: number;
  acceptedAnswers: string[];
  explanation?: string;
  points: number;
}

export interface EditorQuiz {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  chapterId: string | null;
  questions: EditorQuestion[];
  durationMinutes: number;
  maxAttempts: number;
  showAnswersAfterSubmit: boolean;
  availableFrom: string | null;
  dueDate: string | null;
  isPublished: boolean;
}

export type QuizInput = Omit<EditorQuiz, "id">;

export interface VolunteerQuizListItem {
  id: string;
  title: string;
  subjectId: string | null;
  subjectName: string | null;
  chapterId: string | null;
  questionCount: number;
  durationMinutes: number;
  maxAttempts: number;
  isPublished: boolean;
  dueDate: string | null;
  attempts: number;
  averageScore: number | null;
  updatedAt: string;
}

// ── Admin ──
export interface AdminSubject extends Subject {
  isPublished: boolean;
  chapterCount: number;
}

export interface AdminChapter {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  order: number;
  isPublished: boolean;
  videos: { _id: string; title: string; youtubeId: string; durationSeconds?: number; addedBy?: string }[];
}

export interface ContentQueueItem {
  id: string;
  title: string;
  description: string;
  type: ContentType;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  uploader: { id: string; name?: string; email?: string } | null;
  subject: { id: string; name?: string } | null;
  chapter: { id: string; title?: string; order?: number } | null;
  createdAt: string;
}

export interface Analytics {
  totals: { students: number; volunteers: number; admins: number; subjects: number; quizzes: number; pendingContent: number };
  activeUsers: { last7Days: number; last30Days: number };
  quizzes: { attemptsStarted: number; attemptsSubmitted: number; completionRate: number; averageScore: number | null };
  popularSubjects: { subjectId: string; name: string; completions: number }[];
  averageScoreBySubject: { subjectId: string; name: string; averageScore: number; attempts: number }[];
  signupsLast30Days: { day: string; count: number }[];
}

export interface AdminAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: "all" | Role;
  subjectId: { _id: string; name: string } | string | null;
  publishAt: string;
  expiresAt: string | null;
}

export interface AnnouncementInput {
  title: string;
  body: string;
  audience: "all" | Role;
  subjectId?: string | null;
  publishAt?: string;
  expiresAt?: string | null;
}

export type PlatformSettings = {
  siteName: string;
  registrationOpen: boolean;
  maintenanceMode: boolean;
  defaultQuizAttempts: number;
  maxUploadMb: number;
  supportEmail: string;
};

export interface AuditLogEntry {
  id: string;
  action: string;
  actor: { id: string; name?: string; email?: string } | null;
  actorRole: string | null;
  targetType: string | null;
  targetId: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
}
