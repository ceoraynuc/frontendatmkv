"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, History } from "lucide-react";
import { Badge, Card, EmptyState, ErrorState, LoadingState, PageHeader, Pagination } from "@/components/ui";
import { quizzesApi } from "@/lib/api/endpoints";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

export default function QuizHistoryPage() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi(() => quizzesApi.history({ page, limit: 20 }), [page]);

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/dashboard/student/quizzes"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Quizzes
      </Link>
      <PageHeader title="Quiz history" description="Every quiz you have submitted." />

      {loading && !data ? (
        <LoadingState label="Loading history" rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState title="No attempts yet" description="Finished quizzes will be listed here." icon={<History className="h-6 w-6" aria-hidden="true" />} />
      ) : (
        <>
          <Card className="p-0">
            <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
              {data.items.map((a) => (
                <li key={a.attemptId}>
                  <Link
                    href={`/dashboard/student/quizzes/attempts/${a.attemptId}`}
                    className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-800 dark:text-gray-100">{a.quizTitle}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {a.subjectName ? `${a.subjectName} · ` : ""}Attempt {a.attemptNumber} · {formatDate(a.submittedAt, true)}
                        {a.timedOut ? " · Time ran out" : ""}
                      </p>
                    </div>
                    <Badge tone={a.percent >= 50 ? "green" : "red"}>
                      {a.score}/{a.maxScore} ({a.percent}%)
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
