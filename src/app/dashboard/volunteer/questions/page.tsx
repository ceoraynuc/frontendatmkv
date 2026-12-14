"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageCircleQuestion } from "lucide-react";
import { Badge, Card, EmptyState, ErrorState, LoadingState, PageHeader, Pagination, Tabs } from "@/components/ui";
import { questionsApi } from "@/lib/api/endpoints";
import { timeAgo } from "@/lib/format";
import { useApi } from "@/lib/useApi";

type Status = "open" | "answered" | "closed";

export default function VolunteerQuestionsPage() {
  const [status, setStatus] = useState<Status>("open");
  const [page, setPage] = useState(1);
  const list = useApi(() => questionsApi.list({ status, page, limit: 20 }), [status, page]);

  return (
    <div className="space-y-6">
      <PageHeader title="Student questions" description="Questions from your assigned students and unassigned questions." />
      <Tabs<Status>
        label="Filter questions"
        active={status}
        onChange={(k) => {
          setStatus(k);
          setPage(1);
        }}
        tabs={[
          { key: "open", label: "Open" },
          { key: "answered", label: "Answered" },
          { key: "closed", label: "Closed" },
        ]}
      />
      {list.loading ? (
        <LoadingState rows={3} label="Loading questions" />
      ) : list.error || !list.data ? (
        <ErrorState message={list.error ?? "Could not load questions"} onRetry={list.reload} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title={status === "open" ? "No open questions" : `No ${status} questions`}
          icon={<MessageCircleQuestion className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
            {list.data.items.map((q) => (
              <li key={q.id}>
                <Link
                  href={`/dashboard/volunteer/questions/${q.id}`}
                  className="flex flex-col gap-1 px-5 py-4 hover:bg-primary-50 dark:hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-gray-800 dark:text-gray-100">{q.title}</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {q.studentName ?? "Student"}
                      {q.subjectName ? ` · ${q.subjectName}` : ""} · {q.replyCount} {q.replyCount === 1 ? "reply" : "replies"}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {!q.volunteerId && <Badge tone="gray">Unassigned</Badge>}
                    <span className="text-xs text-gray-500 dark:text-gray-400">{timeAgo(q.updatedAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-4">
            <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />
          </div>
        </Card>
      )}
    </div>
  );
}
