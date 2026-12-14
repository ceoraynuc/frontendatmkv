"use client";

import { useState, type FormEvent } from "react";
import { Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { adminApi, subjectsApi } from "@/lib/api/endpoints";
import type { AdminAnnouncement, AnnouncementInput, Role } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

type Audience = "all" | Role;
const audienceLabel: Record<Audience, string> = {
  all: "Everyone",
  student: "Students",
  volunteer: "Volunteers",
  admin: "Admins",
};

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function subjectIdOf(a: AdminAnnouncement): string {
  if (!a.subjectId) return "";
  return typeof a.subjectId === "string" ? a.subjectId : a.subjectId._id;
}

function subjectNameOf(a: AdminAnnouncement): string | null {
  return a.subjectId && typeof a.subjectId === "object" ? a.subjectId.name : null;
}

function AnnouncementModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: AdminAnnouncement | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const subjects = useApi(() => subjectsApi.list({ limit: 100 }), []);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [audience, setAudience] = useState<Audience>(initial?.audience ?? "all");
  const [subjectId, setSubjectId] = useState(initial ? subjectIdOf(initial) : "");
  const [publishAt, setPublishAt] = useState(toLocalInput(initial?.publishAt));
  const [expiresAt, setExpiresAt] = useState(toLocalInput(initial?.expiresAt));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return setError("Title and message are required");
    if (publishAt && expiresAt && new Date(expiresAt) <= new Date(publishAt)) {
      return setError("The expiry date must be after the publish date");
    }
    setError(null);
    setSaving(true);
    const input: AnnouncementInput = {
      title: title.trim(),
      body: body.trim(),
      audience,
      subjectId: subjectId || null,
      ...(publishAt ? { publishAt: new Date(publishAt).toISOString() } : {}),
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
    };
    const res = initial ? await adminApi.updateAnnouncement(initial.id, input) : await adminApi.createAnnouncement(input);
    setSaving(false);
    if (!res.success) return setError(res.error);
    toast(initial ? "Announcement saved" : "Announcement published");
    onSaved();
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit announcement" : "New announcement"} size="lg">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        <Textarea label="Message" value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} rows={5} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Audience" value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
            {(Object.keys(audienceLabel) as Audience[]).map((a) => (
              <option key={a} value={a}>
                {audienceLabel[a]}
              </option>
            ))}
          </Select>
          <Select
            label="Subject (optional)"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            hint="Students see it only if they study this subject"
            disabled={subjects.loading}
          >
            <option value="">All subjects</option>
            {(subjects.data?.items ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.grade})
              </option>
            ))}
          </Select>
          <Input
            label="Publish at (optional)"
            type="datetime-local"
            value={publishAt}
            onChange={(e) => setPublishAt(e.target.value)}
            hint="Empty = now"
          />
          <Input label="Expires at (optional)" type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {initial ? "Save" : "Publish"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminAnnouncementsPage() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const list = useApi(() => adminApi.announcements({ page, limit: 10 }), [page]);
  const [editing, setEditing] = useState<{ item: AdminAnnouncement | null } | null>(null);
  const [toDelete, setToDelete] = useState<AdminAnnouncement | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [now] = useState(() => Date.now());

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const res = await adminApi.deleteAnnouncement(toDelete.id);
    setDeleting(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast("Announcement deleted");
    setToDelete(null);
    list.reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description="Messages shown on dashboards. Publishing one also sends an in-app notification."
        action={
          <Button onClick={() => setEditing({ item: null })} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            New announcement
          </Button>
        }
      />

      {list.loading ? (
        <LoadingState rows={3} label="Loading announcements" />
      ) : list.error || !list.data ? (
        <ErrorState message={list.error ?? "Could not load announcements"} onRetry={list.reload} />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No announcements yet" icon={<Megaphone className="h-6 w-6" aria-hidden="true" />} />
      ) : (
        <>
          <ul className="space-y-3">
            {list.data.items.map((a) => {
              const scheduled = new Date(a.publishAt).getTime() > now;
              const expired = !!a.expiresAt && new Date(a.expiresAt).getTime() <= now;
              return (
                <li key={a.id}>
                  <Card>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-semibold text-gray-800 dark:text-gray-100">{a.title}</h2>
                          <Badge tone="gray">{audienceLabel[a.audience]}</Badge>
                          {subjectNameOf(a) && <Badge tone="gray">{subjectNameOf(a)}</Badge>}
                          {scheduled ? <Badge tone="amber">Scheduled</Badge> : expired ? <Badge tone="gray">Expired</Badge> : <Badge>Live</Badge>}
                        </div>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {formatDate(a.publishAt, true)}
                          {a.expiresAt ? ` — until ${formatDate(a.expiresAt, true)}` : ""}
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{a.body}</p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => setEditing({ item: a })}
                          aria-label={`Edit announcement ${a.title}`}
                          className="rounded-lg p-2 text-gray-500 hover:bg-primary-50 hover:text-primary-700 dark:text-gray-400 dark:hover:bg-white/[0.05] dark:hover:text-primary-350"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setToDelete(a)}
                          aria-label={`Delete announcement ${a.title}`}
                          className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
          <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />
        </>
      )}

      {editing && <AnnouncementModal initial={editing.item} onClose={() => setEditing(null)} onSaved={list.reload} />}
      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete announcement?"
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
        <p className="text-gray-600 dark:text-gray-300">&quot;{toDelete?.title}&quot; will be removed from every dashboard.</p>
      </Modal>
    </div>
  );
}
