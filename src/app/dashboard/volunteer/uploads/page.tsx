"use client";

import { useRef, useState, type FormEvent } from "react";
import { FileText, FileUp, Trash2 } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  ProgressBar,
  Select,
  Tabs,
  Textarea,
  useToast,
} from "@/components/ui";
import { uploadsApi } from "@/lib/api/endpoints";
import { CONTENT_TYPE_LABELS, type ContentType, type Resource } from "@/lib/api/types";
import { formatBytes, formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { SubjectChapterPicker } from "../SubjectChapterPicker";

const MAX_BYTES = 20 * 1024 * 1024;
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp";
const ALLOWED_MIME = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

type StatusFilter = "all" | "pending" | "approved" | "rejected";

function statusBadge(status: Resource["status"]) {
  if (status === "approved") return <Badge tone="green">Approved</Badge>;
  if (status === "rejected") return <Badge tone="red">Rejected</Badge>;
  return <Badge tone="amber">Pending review</Badge>;
}

export default function VolunteerUploadsPage() {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [type, setType] = useState<ContentType>("pdf-note");
  const [description, setDescription] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const mine = useApi(
    () => uploadsApi.mine({ page, limit: 10, status: status === "all" ? undefined : status }),
    [page, status],
  );

  const [toDelete, setToDelete] = useState<Resource | null>(null);
  const [deleting, setDeleting] = useState(false);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "Enter a title";
    if (!file) next.file = "Choose a file";
    else if (file.size > MAX_BYTES) next.file = "The file is larger than 20 MB";
    else if (file.type && !ALLOWED_MIME.includes(file.type)) next.file = "Only PDF, PNG, JPEG and WebP files are allowed";
    else if (type === "pdf-note" && file.type && file.type !== "application/pdf") next.file = "PDF notes must be a PDF file";
    else if (type === "image-note" && file.type === "application/pdf") next.file = "Image notes must be PNG, JPEG or WebP";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!validate() || !file) return;
    setUploading(true);
    setProgress(0);
    const res = await uploadsApi.upload(
      {
        file,
        title: title.trim(),
        type,
        description: description.trim() || undefined,
        subjectId: subjectId || undefined,
        chapterId: chapterId || undefined,
      },
      setProgress,
    );
    setUploading(false);
    if (!res.success) {
      setFormError(res.error);
      toast(res.error, "error");
      return;
    }
    toast(res.data.status === "approved" ? "Uploaded and published" : "Uploaded — waiting for admin approval");
    setTitle("");
    setDescription("");
    setFile(null);
    setProgress(0);
    if (fileRef.current) fileRef.current.value = "";
    mine.reload();
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const res = await uploadsApi.remove(toDelete.id);
    setDeleting(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast("Upload deleted");
    setToDelete(null);
    mine.reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Upload notes and papers" description="Uploads are checked by an admin before students can see them." />

      <Card>
        <CardHeader title="New upload" icon={<FileUp className="h-5 w-5" aria-hidden="true" />} />
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {formError && <Alert>{formError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} error={errors.title} required />
            <Select label="Type" value={type} onChange={(e) => setType(e.target.value as ContentType)}>
              {(Object.keys(CONTENT_TYPE_LABELS) as ContentType[]).map((t) => (
                <option key={t} value={t}>
                  {CONTENT_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          </div>
          <SubjectChapterPicker
            subjectId={subjectId}
            chapterId={chapterId}
            onSubjectChange={setSubjectId}
            onChapterChange={setChapterId}
          />
          <Textarea label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} />
          <Input
            ref={fileRef}
            label="File"
            type="file"
            accept={ACCEPT}
            hint="PDF, PNG, JPEG or WebP, up to 20 MB"
            error={errors.file}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="file:mr-3 file:rounded-md file:border-0 file:bg-primary-50 file:px-3 file:py-1 file:text-primary-700 dark:file:bg-white/[0.08] dark:file:text-primary-350"
          />
          {file && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {file.name} — {formatBytes(file.size)}
            </p>
          )}
          {uploading && <ProgressBar value={progress} label="Uploading" showValue />}
          <Button type="submit" loading={uploading} icon={<FileUp className="h-4 w-4" aria-hidden="true" />}>
            Upload
          </Button>
        </form>
      </Card>

      <Card>
        <CardHeader title="My uploads" icon={<FileText className="h-5 w-5" aria-hidden="true" />} />
        <Tabs<StatusFilter>
          label="Filter uploads by status"
          active={status}
          onChange={(k) => {
            setStatus(k);
            setPage(1);
          }}
          tabs={[
            { key: "all", label: "All" },
            { key: "pending", label: "Pending" },
            { key: "approved", label: "Approved" },
            { key: "rejected", label: "Rejected" },
          ]}
        />
        <div className="mt-4">
          {mine.loading ? (
            <LoadingState rows={3} label="Loading your uploads" />
          ) : mine.error || !mine.data ? (
            <ErrorState message={mine.error ?? "Could not load uploads"} onRetry={mine.reload} />
          ) : mine.data.items.length === 0 ? (
            <EmptyState title="No uploads here" description="Files you upload will appear here with their review status." />
          ) : (
            <>
              <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                {mine.data.items.map((r) => (
                  <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-gray-800 dark:text-gray-100">{r.title}</span>
                        {statusBadge(r.status)}
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {CONTENT_TYPE_LABELS[r.type]}
                        {r.subjectName ? ` · ${r.subjectName}` : ""}
                        {r.chapterTitle ? ` · ${r.chapterTitle}` : ""} · {formatBytes(r.sizeBytes)} · {formatDate(r.createdAt)}
                      </p>
                      {r.status === "rejected" && r.rejectionReason && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">Reason: {r.rejectionReason}</p>
                      )}
                    </div>
                    {r.status !== "approved" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setToDelete(r)}
                        aria-label={`Delete ${r.title}`}
                        icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                      >
                        Delete
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              <Pagination page={mine.data.page} totalPages={mine.data.totalPages} onChange={setPage} />
            </>
          )}
        </div>
      </Card>

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete upload?"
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
          &quot;{toDelete?.title}&quot; will be removed permanently.
        </p>
      </Modal>
    </div>
  );
}
