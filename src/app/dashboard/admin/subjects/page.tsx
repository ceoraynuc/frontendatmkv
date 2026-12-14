"use client";

import { useState, type FormEvent } from "react";
import { BookOpen, ChevronDown, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Spinner,
  Textarea,
  useToast,
} from "@/components/ui";
import { adminApi } from "@/lib/api/endpoints";
import type { AdminChapter, AdminSubject } from "@/lib/api/types";
import { useApi } from "@/lib/useApi";

const iconBtn =
  "rounded-lg p-2 text-gray-500 hover:bg-primary-50 hover:text-primary-700 dark:text-gray-400 dark:hover:bg-white/[0.05] dark:hover:text-primary-350";
const dangerBtn =
  "rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20 dark:hover:text-red-400";

function SubjectModal({
  open,
  subject,
  onClose,
  onSaved,
}: {
  open: boolean;
  subject: AdminSubject | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(subject?.name ?? "");
  const [grade, setGrade] = useState(subject?.grade ?? "9-10");
  const [description, setDescription] = useState(subject?.description ?? "");
  const [order, setOrder] = useState(String(subject?.order ?? 0));
  const [isPublished, setIsPublished] = useState(subject?.isPublished ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !grade.trim()) return setError("Name and grade are required");
    const ord = Number(order);
    if (!Number.isInteger(ord) || ord < 0) return setError("Order must be a whole number");
    setError(null);
    setSaving(true);
    const input = { name: name.trim(), grade: grade.trim(), description: description.trim(), order: ord, isPublished };
    const res = subject ? await adminApi.updateSubject(subject.id, input) : await adminApi.createSubject(input);
    setSaving(false);
    if (!res.success) return setError(res.error);
    toast(subject ? "Subject saved" : "Subject created");
    onSaved();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={subject ? `Edit ${subject.name}` : "New subject"}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Grade / class range" value={grade} onChange={(e) => setGrade(e.target.value)} maxLength={20} hint="e.g. 9-10 or 11-12" />
          <Input label="Order" type="number" min={0} value={order} onChange={(e) => setOrder(e.target.value)} />
        </div>
        <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} />
        <Checkbox label="Published" description="Students only see published subjects." checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ChapterModal({
  open,
  subjectId,
  chapter,
  onClose,
  onSaved,
}: {
  open: boolean;
  subjectId: string;
  chapter: AdminChapter | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [title, setTitle] = useState(chapter?.title ?? "");
  const [order, setOrder] = useState(chapter ? String(chapter.order) : "");
  const [description, setDescription] = useState(chapter?.description ?? "");
  const [isPublished, setIsPublished] = useState(chapter?.isPublished ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Enter a title");
    const ord = order.trim() ? Number(order) : undefined;
    if (ord !== undefined && (!Number.isInteger(ord) || ord < 1)) return setError("Chapter number must be 1 or more");
    setError(null);
    setSaving(true);
    const input = { title: title.trim(), description: description.trim(), isPublished, ...(ord !== undefined ? { order: ord } : {}) };
    const res = chapter ? await adminApi.updateChapter(chapter.id, input) : await adminApi.createChapter(subjectId, input);
    setSaving(false);
    if (!res.success) return setError(res.error);
    toast(chapter ? "Chapter saved" : "Chapter created");
    onSaved();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={chapter ? `Edit chapter ${chapter.order}` : "New chapter"}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        <Input
          label="Chapter number"
          type="number"
          min={1}
          value={order}
          onChange={(e) => setOrder(e.target.value)}
          hint={chapter ? undefined : "Leave empty to add it at the end"}
        />
        <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} />
        <Checkbox label="Published" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ChaptersPanel({ subject, onChanged }: { subject: AdminSubject; onChanged: () => void }) {
  const toast = useToast();
  const chapters = useApi(() => adminApi.chapters(subject.id), [subject.id]);
  const [editing, setEditing] = useState<{ chapter: AdminChapter | null } | null>(null);
  const [toDelete, setToDelete] = useState<AdminChapter | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const res = await adminApi.deleteChapter(toDelete.id);
    setDeleting(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast("Chapter deleted");
    setToDelete(null);
    chapters.reload();
    onChanged();
  }

  return (
    <div className="mt-4 border-t border-gray-200 pt-4 dark:border-white/[0.08]">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Chapters</h3>
        <Button size="sm" variant="secondary" onClick={() => setEditing({ chapter: null })} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
          Add chapter
        </Button>
      </div>
      {chapters.loading ? (
        <Spinner label="Loading chapters" />
      ) : chapters.error || !chapters.data ? (
        <ErrorState message={chapters.error ?? "Could not load chapters"} onRetry={chapters.reload} />
      ) : chapters.data.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No chapters yet.</p>
      ) : (
        <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
          {chapters.data.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-gray-800 dark:text-gray-100">
                  {c.order}. {c.title}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {c.videos.length} video{c.videos.length === 1 ? "" : "s"}
                  {!c.isPublished && " · Draft"}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" className={iconBtn} onClick={() => setEditing({ chapter: c })} aria-label={`Edit chapter ${c.order} ${c.title}`}>
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" className={dangerBtn} onClick={() => setToDelete(c)} aria-label={`Delete chapter ${c.order} ${c.title}`}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ChapterModal
          open
          subjectId={subject.id}
          chapter={editing.chapter}
          onClose={() => setEditing(null)}
          onSaved={() => {
            chapters.reload();
            onChanged();
          }}
        />
      )}
      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete chapter?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-gray-600 dark:text-gray-300">
          Chapter &quot;{toDelete?.title}&quot; and its videos will be deleted. Its notes and quizzes stay in the subject without a chapter.
        </p>
      </Modal>
    </div>
  );
}

export default function AdminSubjectsPage() {
  const toast = useToast();
  const subjects = useApi(() => adminApi.subjects(), []);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ subject: AdminSubject | null } | null>(null);
  const [toDelete, setToDelete] = useState<AdminSubject | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const res = await adminApi.deleteSubject(toDelete.id);
    setDeleting(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast("Subject deleted");
    setToDelete(null);
    subjects.reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects and chapters"
        description="Organise learning content. Volunteers add videos, notes and quizzes to these chapters."
        action={
          <Button onClick={() => setEditing({ subject: null })} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            New subject
          </Button>
        }
      />

      {subjects.loading ? (
        <LoadingState rows={4} label="Loading subjects" />
      ) : subjects.error || !subjects.data ? (
        <ErrorState message={subjects.error ?? "Could not load subjects"} onRetry={subjects.reload} />
      ) : subjects.data.length === 0 ? (
        <EmptyState
          title="No subjects yet"
          icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
          action={<Button onClick={() => setEditing({ subject: null })}>Create the first subject</Button>}
        />
      ) : (
        <div className="space-y-3">
          {subjects.data.map((s) => {
            const open = expanded === s.id;
            return (
              <Card key={s.id}>
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : s.id)}
                    aria-expanded={open}
                    aria-controls={`chapters-${s.id}`}
                    className="flex min-w-0 flex-1 items-start gap-2 text-left"
                  >
                    {open ? (
                      <ChevronDown className="mt-0.5 h-5 w-5 shrink-0 text-primary-700 dark:text-primary-350" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="mt-0.5 h-5 w-5 shrink-0 text-gray-500" aria-hidden="true" />
                    )}
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-gray-800 dark:text-gray-100">{s.name}</span>
                        <Badge tone="gray">{s.grade}</Badge>
                        {!s.isPublished && <Badge tone="amber">Draft</Badge>}
                      </span>
                      <span className="block text-sm text-gray-500 dark:text-gray-400">
                        {s.chapterCount} chapter{s.chapterCount === 1 ? "" : "s"}
                        {s.description ? ` · ${s.description}` : ""}
                      </span>
                    </span>
                  </button>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" className={iconBtn} onClick={() => setEditing({ subject: s })} aria-label={`Edit ${s.name}`}>
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button type="button" className={dangerBtn} onClick={() => setToDelete(s)} aria-label={`Delete ${s.name}`}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                {open && (
                  <div id={`chapters-${s.id}`}>
                    <ChaptersPanel subject={s} onChanged={subjects.reload} />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {editing && (
        <SubjectModal open subject={editing.subject} onClose={() => setEditing(null)} onSaved={subjects.reload} />
      )}
      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete subject?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-gray-600 dark:text-gray-300">
          &quot;{toDelete?.name}&quot; can only be deleted when it has no chapters.
        </p>
        {toDelete && toDelete.chapterCount > 0 && (
          <div className="mt-3">
            <Alert>This subject still has {toDelete.chapterCount} chapter(s). Delete them first.</Alert>
          </div>
        )}
      </Modal>
    </div>
  );
}
