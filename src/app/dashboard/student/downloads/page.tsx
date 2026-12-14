"use client";

import { useEffect, useState } from "react";
import { Download, Eye, FileText, Image as ImageIcon, Lightbulb, Search, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  Select,
  useToast,
} from "@/components/ui";
import { downloadsApi, subjectsApi } from "@/lib/api/endpoints";
import { CONTENT_TYPE_LABELS, type ContentType, type Resource } from "@/lib/api/types";
import { formatBytes, formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

const TIP_KEY = "mkv-offline-tip-dismissed";

export default function DownloadsPage() {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [type, setType] = useState<ContentType | "">("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [showTip, setShowTip] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(TIP_KEY) === "1";
    } catch {
      dismissed = false;
    }
    // Read after mount so server and client render the same markup.
    const id = setTimeout(() => setShowTip(!dismissed), 0);
    return () => clearTimeout(id);
  }, []);

  const subjects = useApi(() => subjectsApi.list({ limit: 100 }), []);
  const { data, error, loading, reload } = useApi(
    () => downloadsApi.list({ q: search, subjectId, type: type || undefined, page, limit: 20 }),
    [search, subjectId, type, page],
  );

  function dismissTip() {
    setShowTip(false);
    try {
      localStorage.setItem(TIP_KEY, "1");
    } catch {
      // ignore
    }
  }

  async function open(item: Resource, inline: boolean) {
    setBusy(item.id + (inline ? "-p" : "-d"));
    const win = inline ? window.open("", "_blank") : null;
    const res = await downloadsApi.link(item.id, inline);
    setBusy(null);
    if (!res.success) {
      win?.close();
      toast(res.error, "error");
      return;
    }
    if (win) {
      win.opener = null;
      win.location.href = res.data.url;
    } else {
      window.location.assign(res.data.url);
      toast("Saved — you can open it offline from your Downloads folder");
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Download center" description="Notes, summaries and past papers approved by our volunteers." />

      {showTip && (
        <Card className="mb-6 flex items-start gap-3 border-primary-200 bg-primary-50 dark:border-white/[0.08]">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-primary-700 dark:text-primary-350" aria-hidden="true" />
          <p className="flex-1 text-sm text-gray-700 dark:text-gray-300">
            Study without internet: download notes and papers while you are online, then open them from your device&apos;s
            Downloads folder any time — no data needed.
          </p>
          <button
            type="button"
            onClick={dismissTip}
            aria-label="Dismiss offline reading tip"
            className="rounded p-1 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </Card>
      )}

      <form
        role="search"
        className="mb-6 grid gap-3 md:grid-cols-[1fr_200px_200px_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setSearch(query.trim());
        }}
      >
        <Input aria-label="Search files" placeholder="Search by title" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select
          aria-label="Filter by subject"
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All subjects</option>
          {subjects.data?.items.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.grade})
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by type"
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
        <Button type="submit" icon={<Search className="h-4 w-4" aria-hidden="true" />}>
          Search
        </Button>
      </form>

      {loading && !data ? (
        <LoadingState label="Loading files" rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No files found"
          description={search || subjectId || type ? "Try other filters." : "Approved resources will appear here."}
          icon={<FileText className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2">
            {data.items.map((item) => {
              const Icon = item.mimeType.startsWith("image/") ? ImageIcon : FileText;
              return (
                <li key={item.id}>
                  <Card className="flex h-full flex-col">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700 dark:bg-white/[0.06] dark:text-primary-350">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-semibold text-gray-800 dark:text-gray-100">{item.title}</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {[item.subjectName, item.chapterTitle].filter(Boolean).join(" · ") || "General"}
                        </p>
                      </div>
                      <Badge tone="gray">{CONTENT_TYPE_LABELS[item.type]}</Badge>
                    </div>
                    {item.description && (
                      <p className="mt-2 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">{item.description}</p>
                    )}
                    <p className="mt-3 flex-1 text-xs text-gray-500 dark:text-gray-400">
                      {item.mimeType === "application/pdf" ? "PDF" : "Image"} · {formatBytes(item.sizeBytes)} ·{" "}
                      {formatDate(item.createdAt)} · {item.downloads} downloads
                    </p>
                    <div className="mt-4 flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={busy === item.id + "-p"}
                        onClick={() => open(item, true)}
                        aria-label={`Preview ${item.title}`}
                        icon={<Eye className="h-4 w-4" aria-hidden="true" />}
                      >
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        loading={busy === item.id + "-d"}
                        onClick={() => open(item, false)}
                        aria-label={`Download ${item.title}`}
                        icon={<Download className="h-4 w-4" aria-hidden="true" />}
                      >
                        Download
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
