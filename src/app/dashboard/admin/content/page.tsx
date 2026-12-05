"use client";

import { useState, type FormEvent } from "react";
import { Check, Eye, FileCheck, X } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Tabs,
  Textarea,
  useToast,
} from "@/components/ui";
import { adminApi, downloadsApi } from "@/lib/api/endpoints";
import { CONTENT_TYPE_LABELS, type ContentQueueItem, type ContentType } from "@/lib/api/types";
import { formatBytes, formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

type Status = "pending" | "approved" | "rejected";

export default function AdminContentPage() {
  const toast = useToast();
  const [status, setStatus] = useState<Status>("pending");
  const [type, setType] = useState<ContentType | "">("");
  const [page, setPage] = useState(1);
  const list = useApi(
    () => adminApi.content({ status, type: type || undefined, page, limit: 20 }),
    [status, type, page],
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<ContentQueueItem | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  async function preview(item: ContentQueueItem) {
    // Open the tab synchronously so pop-up blockers allow it, then point it at the signed URL.
    const win = window.open("", "_blank");
    if (win) win.opener = null;
    const res = await downloadsApi.link(item.id, true);
    if (!res.success) {
      win?.close();
      toast(res.error, "error");
      return;
    }
    if (win) win.location.href = res.data.url;
    else window.open(res.data.url, "_blank", "noopener");
  }

  async function approve(item: ContentQueueItem) {
    setBusyId(item.id);
    const res = await adminApi.approve(item.id);
    setBusyId(null);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast(`"${item.title}" approved. Students have been notified.`);
    list.reload();
  }

  async function submitReject(e: FormEvent) {
    e.preventDefault();
    if (!rejecting) return;
    if (!reason.trim()) {
      setReasonError("Tell the volunteer why, so they can fix it");
      return;
    }
    setBusyId(rejecting.id);
    const res = await adminApi.reject(rejecting.id, reason.trim());
    setBusyId(null);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast(`"${rejecting.title}" rejected`);
    setRejecting(null);
    setReason("");
    list.reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Content approval" description="Check volunteer uploads before students can download them." />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Status>
          label="Filter by status"
          active={status}
          onChange={(k) => {
            setStatus(k);
            setPage(1);
          }}
          tabs={[
            { key: "pending", label: "Pending" },
            { key: "approved", label: "Approved" },
            { key: "rejected", label: "Rejected" },
          ]}
        />
        <div className="sm:w-56">
          <Select
            label="Type"
            value={type}
            onChange={(e) => {
              setType(e.target.value as ContentType | "");
              setPage(1);
            }}
          >
            <option value="">All types</option>
            {(Object.keys(CONTENT_TYPE_LABELS) as ContentType[]).map((t) => (
              <option key={t} value={t}>
                {CONTENT_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {list.loading ? (
        <LoadingState rows={4} label="Loading content" />
      ) : list.error || !list.data ? (
        <ErrorState message={list.error ?? "Could not load content"} onRetry={list.reload} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title={status === "pending" ? "Nothing waiting for review" : `No ${status} content`}
          icon={<FileCheck className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <>
          <ul className="space-y-3">
            {list.data.items.map((item) => (
              <li key={item.id}>
                <Card className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-gray-800 dark:text-gray-100">{item.title}</span>
                      <Badge tone="gray">{CONTENT_TYPE_LABELS[item.type]}</Badge>
                      {item.status === "pending" && <Badge tone="amber">Pending</Badge>}
                      {item.status === "approved" && <Badge>Approved</Badge>}
                      {item.status === "rejected" && <Badge tone="red">Rejected</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {item.uploader?.name ?? "Unknown uploader"}
                      {item.subject?.name ? ` · ${item.subject.name}` : ""}
                      {item.chapter?.title ? ` · Ch. ${item.chapter.order}: ${item.chapter.title}` : ""} ·{" "}
                      {formatBytes(item.sizeBytes)} · {formatDate(item.createdAt)}
                    </p>
                    {item.description && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{item.description}</p>}
                    {item.rejectionReason && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">Reason: {item.rejectionReason}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => preview(item)}
                      aria-label={`Preview ${item.title}`}
                      icon={<Eye className="h-4 w-4" aria-hidden="true" />}
                    >
                      Preview
                    </Button>
                    {item.status !== "approved" && (
                      <Button
                        size="sm"
                        loading={busyId === item.id && !rejecting}
                        onClick={() => approve(item)}
                        aria-label={`Approve ${item.title}`}
                        icon={<Check className="h-4 w-4" aria-hidden="true" />}
                      >
                        Approve
                      </Button>
                    )}
                    {item.status !== "rejected" && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setRejecting(item);
                          setReason("");
                          setReasonError(null);
                        }}
                        aria-label={`Reject ${item.title}`}
                        icon={<X className="h-4 w-4" aria-hidden="true" />}
                      >
                        Reject
                      </Button>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />
        </>
      )}

      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title={`Reject "${rejecting?.title ?? ""}"`}>
        <form onSubmit={submitReject} className="space-y-4">
          <Alert tone="info">The volunteer will see this reason.</Alert>
          <Textarea label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={4} error={reasonError} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={!!rejecting && busyId === rejecting.id}>
              Reject
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
