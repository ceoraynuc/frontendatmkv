// src/lib/api/endpoints.ts
// Typed wrappers for every backend endpoint. Pages import from here.

import { api, setSession, uploadWithProgress, type Session } from "@/lib/api";
import type * as T from "@/lib/api/types";

type PageQuery = { page?: number; limit?: number };

// ── Auth ──
export const authApi = {
  async login(email: string, password: string) {
    const res = await api.post<Session>("/auth/login", { email, password }, { auth: false });
    if (res.success) setSession(res.data);
    return res;
  },
  async register(input: { name: string; email: string; password: string; grade?: string }) {
    const res = await api.post<Session>("/auth/register", input, { auth: false });
    if (res.success) setSession(res.data);
    return res;
  },
  async logout() {
    const res = await api.post<{ message: string }>("/auth/logout");
    setSession(null);
    return res;
  },
  forgotPassword: (email: string) =>
    api.post<{ message: string }>("/auth/forgot-password", { email }, { auth: false }),
  resetPassword: (token: string, newPassword: string) =>
    api.post<{ message: string }>("/auth/reset-password", { token, newPassword }, { auth: false }),
};

// ── Current user ──
export const userApi = {
  me: () => api.get<T.Profile>("/user/me"),
  update: (input: T.ProfileUpdate) => api.put<T.Profile>("/user/me", input),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put<{ message: string; accessToken: string }>("/user/me/password", { currentPassword, newPassword }),
  uploadAvatar: (file: File, onProgress?: (p: number) => void) => {
    const form = new FormData();
    form.append("avatar", file);
    return uploadWithProgress<{ avatarUrl: string }>("/user/me/avatar", form, onProgress);
  },
};

// ── Learning ──
export const subjectsApi = {
  list: (q: PageQuery & { grade?: string; q?: string } = {}) => api.get<T.Paged<T.SubjectListItem>>("/subjects", q),
  get: (id: string) => api.get<T.SubjectDetail>(`/subjects/${id}`),
  chapter: (id: string) => api.get<T.ChapterDetail>(`/chapters/${id}`),
};

export const progressApi = {
  get: () => api.get<T.Progress>("/user/progress"),
  completeChapter: (chapterId: string) => api.post<T.Progress>(`/user/progress/chapter/${chapterId}/complete`),
  addTime: (seconds: number, chapterId?: string) =>
    api.post<{ recordedSeconds: number }>("/user/progress/time", { seconds, chapterId }),
};

export const quizzesApi = {
  list: (subjectId?: string) => api.get<T.QuizLists>("/quizzes", { subjectId }),
  get: (id: string) => api.get<T.QuizForStudent>(`/quizzes/${id}`),
  start: (id: string) => api.post<T.StartedAttempt>(`/quizzes/${id}/start`),
  submit: (id: string, answers: T.AnswerInput[], attemptId?: string) =>
    api.post<T.QuizResult>(`/quizzes/${id}/submit`, { answers, attemptId }),
  attempt: (attemptId: string) => api.get<T.QuizResult>(`/quizzes/attempts/${attemptId}`),
  history: (q: PageQuery = {}) => api.get<T.Paged<T.QuizHistoryItem>>("/quizzes/history", q),
};

export const studentApi = {
  dashboard: () => api.get<T.StudentDashboard>("/student/dashboard"),
};

// ── Downloads & uploads ──
export const downloadsApi = {
  list: (q: PageQuery & { subjectId?: string; chapterId?: string; type?: T.ContentType; q?: string } = {}) =>
    api.get<T.Paged<T.Resource>>("/downloads", q),
  link: (id: string, inline = false) =>
    api.get<T.DownloadLink>(`/downloads/${id}`, { inline: inline ? 1 : undefined }),
};

export const uploadsApi = {
  upload: (
    input: { file: File; title: string; type: T.ContentType; description?: string; subjectId?: string; chapterId?: string },
    onProgress?: (p: number) => void,
  ) => {
    const form = new FormData();
    form.append("title", input.title);
    form.append("type", input.type);
    if (input.description) form.append("description", input.description);
    if (input.subjectId) form.append("subjectId", input.subjectId);
    if (input.chapterId) form.append("chapterId", input.chapterId);
    form.append("file", input.file);
    return uploadWithProgress<T.Resource>("/upload", form, onProgress);
  },
  mine: (q: PageQuery & { status?: "pending" | "approved" | "rejected" } = {}) =>
    api.get<T.Paged<T.Resource>>("/uploads/mine", q),
  remove: (id: string) => api.del<{ id: string }>(`/uploads/${id}`),
};

// ── Notifications & announcements ──
export const notificationsApi = {
  list: (q: PageQuery & { unread?: boolean } = {}) =>
    api.get<T.Paged<T.AppNotification> & { unread: number }>("/notifications", q),
  read: (id: string) => api.post<{ id: string }>(`/notifications/${id}/read`),
  readAll: () => api.post<{ updated: number }>("/notifications/read-all"),
};

export const announcementsApi = {
  list: (q: PageQuery = {}) => api.get<T.Paged<T.Announcement>>("/announcements", q),
};

// ── Questions ──
export const questionsApi = {
  list: (q: PageQuery & { status?: "open" | "answered" | "closed" } = {}) =>
    api.get<T.Paged<T.QuestionThread>>("/questions", q),
  get: (id: string) => api.get<T.QuestionThread>(`/questions/${id}`),
  ask: (input: { title: string; body: string; subjectId?: string; chapterId?: string }) =>
    api.post<T.QuestionThread>("/questions", input),
  answer: (id: string, body: string) => api.post<T.QuestionThread>(`/questions/${id}/answer`, { body }),
  reply: (id: string, body: string) => api.post<T.QuestionThread>(`/questions/${id}/reply`, { body }),
  close: (id: string) => api.post<T.QuestionThread>(`/questions/${id}/close`),
};

// ── Volunteer portal ──
export const volunteerApi = {
  dashboard: () => api.get<T.VolunteerDashboard>("/volunteer/dashboard"),
  students: (q: PageQuery & { q?: string } = {}) => api.get<T.Paged<T.AssignedStudent>>("/volunteer/students", q),
  studentProgress: (id: string) =>
    api.get<{ student: { id: string; name: string; email: string; grade: string | null }; progress: T.Progress }>(
      `/volunteer/students/${id}/progress`,
    ),
  addVideo: (chapterId: string, input: { url: string; title: string; durationSeconds?: number }) =>
    api.post<T.Video>(`/volunteer/chapters/${chapterId}/videos`, input),
  removeVideo: (chapterId: string, videoId: string) =>
    api.del<{ id: string }>(`/volunteer/chapters/${chapterId}/videos/${videoId}`),
  quizzes: (q: PageQuery & { subjectId?: string } = {}) =>
    api.get<T.Paged<T.VolunteerQuizListItem>>("/volunteer/quizzes", q),
  quiz: (id: string) => api.get<T.EditorQuiz>(`/volunteer/quizzes/${id}`),
  createQuiz: (input: T.QuizInput) => api.post<{ id: string }>("/volunteer/quizzes", input),
  updateQuiz: (id: string, input: Partial<T.QuizInput>) => api.put<{ id: string }>(`/volunteer/quizzes/${id}`, input),
  deleteQuiz: (id: string) => api.del<{ id: string }>(`/volunteer/quizzes/${id}`),
};

// ── Admin portal ──
export const adminApi = {
  users: (q: PageQuery & { q?: string; role?: T.Role; status?: "active" | "blocked"; volunteerId?: string } = {}) =>
    api.get<T.Paged<T.AdminUser>>("/admin/users", q),
  createUser: (input: { name: string; email: string; password: string; role: T.Role; grade?: string }) =>
    api.post<T.Profile>("/admin/users", input),
  updateUser: (id: string, input: { role?: T.Role; status?: "active" | "blocked"; name?: string; grade?: string }) =>
    api.patch<T.Profile>(`/admin/users/${id}`, input),
  assignStudents: (volunteerId: string, studentIds: string[]) =>
    api.post<{ assigned: number }>(`/admin/volunteers/${volunteerId}/students`, { studentIds }),
  unassignStudent: (studentId: string) => api.del<{ id: string }>(`/admin/students/${studentId}/volunteer`),

  subjects: () => api.get<T.AdminSubject[]>("/admin/subjects"),
  createSubject: (input: { name: string; grade: string; description?: string; order?: number; isPublished?: boolean }) =>
    api.post<T.AdminSubject>("/admin/subjects", input),
  updateSubject: (
    id: string,
    input: Partial<{ name: string; grade: string; description: string; order: number; isPublished: boolean }>,
  ) => api.put<T.AdminSubject>(`/admin/subjects/${id}`, input),
  deleteSubject: (id: string) => api.del<{ id: string }>(`/admin/subjects/${id}`),
  chapters: (subjectId: string) => api.get<T.AdminChapter[]>(`/admin/subjects/${subjectId}/chapters`),
  createChapter: (subjectId: string, input: { title: string; order?: number; description?: string; isPublished?: boolean }) =>
    api.post<T.AdminChapter>(`/admin/subjects/${subjectId}/chapters`, input),
  updateChapter: (id: string, input: Partial<{ title: string; order: number; description: string; isPublished: boolean }>) =>
    api.put<T.AdminChapter>(`/admin/chapters/${id}`, input),
  deleteChapter: (id: string) => api.del<{ id: string }>(`/admin/chapters/${id}`),

  content: (q: PageQuery & { status?: "pending" | "approved" | "rejected"; type?: T.ContentType } = {}) =>
    api.get<T.Paged<T.ContentQueueItem>>("/admin/content", q),
  approve: (id: string) => api.post<{ id: string; status: string }>(`/admin/content/${id}/approve`),
  reject: (id: string, reason: string) =>
    api.post<{ id: string; status: string }>(`/admin/content/${id}/reject`, { reason }),

  analytics: () => api.get<T.Analytics>("/admin/analytics"),

  announcements: (q: PageQuery = {}) => api.get<T.Paged<T.AdminAnnouncement>>("/admin/announcements", q),
  createAnnouncement: (input: T.AnnouncementInput) => api.post<T.AdminAnnouncement>("/admin/announcements", input),
  updateAnnouncement: (id: string, input: Partial<T.AnnouncementInput>) =>
    api.put<T.AdminAnnouncement>(`/admin/announcements/${id}`, input),
  deleteAnnouncement: (id: string) => api.del<{ id: string }>(`/admin/announcements/${id}`),

  settings: () => api.get<T.PlatformSettings>("/admin/settings"),
  updateSettings: (input: Partial<T.PlatformSettings>) =>
    api.put<Partial<T.PlatformSettings>>("/admin/settings", input),

  auditLogs: (q: PageQuery & { action?: string; actorId?: string } = {}) =>
    api.get<T.Paged<T.AuditLogEntry>>("/admin/audit-logs", q),
};
