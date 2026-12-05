"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { notificationsApi } from "@/lib/api/endpoints";
import type { AppNotification } from "@/lib/api/types";
import { useApi } from "@/lib/useApi";
import { formatDate, timeAgo } from "@/lib/format";
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader, Pagination, Tabs, useToast } from "@/components/ui";

type Filter = "all" | "unread";

export default function NotificationsPage() {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const { data, error, loading, reload, setData } = useApi(
    () => notificationsApi.list({ page, limit: 20, unread: filter === "unread" ? true : undefined }),
    [page, filter],
  );

  function markLocal(ids: string[] | "all") {
    setData((d) =>
      d
        ? {
            ...d,
            items: d.items.map((n) => (ids === "all" || ids.includes(n.id) ? { ...n, read: true } : n)),
            unread: ids === "all" ? 0 : Math.max(0, d.unread - ids.length),
          }
        : d,
    );
  }

  async function open(n: AppNotification) {
    if (!n.read) {
      markLocal([n.id]);
      void notificationsApi.read(n.id);
    }
    if (n.link) router.push(n.link);
  }

  async function markAll() {
    markLocal("all");
    const res = await notificationsApi.readAll();
    if (!res.success) toast(res.error, "error");
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={data ? `${data.unread} unread` : undefined}
        action={
          data && data.unread > 0 ? (
            <Button variant="secondary" onClick={markAll} icon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}>
              Mark all read
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4">
        <Tabs
          label="Filter notifications"
          active={filter}
          onChange={(k) => {
            setFilter(k);
            setPage(1);
          }}
          tabs={[
            { key: "all", label: "All" },
            { key: "unread", label: "Unread", count: data?.unread },
          ]}
        />
      </div>

      {loading && !data && <LoadingState label="Loading notifications" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.items.length === 0 && (
        <EmptyState
          icon={<Bell className="h-6 w-6" aria-hidden="true" />}
          title={filter === "unread" ? "No unread notifications" : "No notifications yet"}
          description="New lectures, quizzes and answers will show up here."
        />
      )}
      {data && data.items.length > 0 && (
        <Card className="p-0">
          <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
            {data.items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => open(n)}
                  className="flex w-full gap-3 px-5 py-4 text-left hover:bg-primary-50 dark:hover:bg-white/[0.04]"
                >
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.read ? "bg-gray-200 dark:bg-white/[0.12]" : "bg-primary-700 dark:bg-primary-350"}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block ${n.read ? "text-gray-700 dark:text-gray-300" : "font-semibold text-gray-800 dark:text-gray-100"}`}>
                      {n.title}
                      {!n.read && <span className="sr-only"> (unread)</span>}
                    </span>
                    {n.body && <span className="mt-0.5 block text-sm text-gray-500 dark:text-gray-400">{n.body}</span>}
                  </span>
                  <time dateTime={n.createdAt} title={formatDate(n.createdAt, true)} className="shrink-0 text-xs text-gray-400">
                    {timeAgo(n.createdAt)}
                  </time>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
