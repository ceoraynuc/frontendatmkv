"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, Clock, FileQuestion, PlayCircle } from "lucide-react";
import { Card, EmptyState, ErrorState, LoadingState, PageHeader, ProgressBar } from "@/components/ui";
import { subjectsApi } from "@/lib/api/endpoints";
import { formatDuration } from "@/lib/format";
import { useApi } from "@/lib/useApi";

export default function SubjectDetailPage() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const { data, error, loading, reload } = useApi(() => subjectsApi.get(subjectId), [subjectId]);

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/dashboard/student/subjects"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All subjects
      </Link>

      {loading && !data ? (
        <LoadingState label="Loading subject" rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <>
          <PageHeader title={data.name} description={data.description || `Class ${data.grade}`} />
          <Card className="mb-6">
            <ProgressBar
              value={data.percent}
              label={`${data.completedChapters} of ${data.chapters.length} chapters completed`}
              showValue
            />
          </Card>

          {data.chapters.length === 0 ? (
            <EmptyState title="No chapters yet" description="Chapters will appear here once volunteers add them." />
          ) : (
            <ol className="space-y-3">
              {data.chapters.map((c) => (
                <li key={c.id}>
                  <Link href={`/dashboard/student/subjects/${data.id}/${c.order}`} className="block">
                    <Card className="flex items-center gap-4 transition hover:border-primary-300 dark:hover:border-primary-350/40">
                      {c.completed ? (
                        <CheckCircle2 className="h-6 w-6 shrink-0 text-primary-700 dark:text-primary-350" aria-label="Completed" />
                      ) : (
                        <Circle className="h-6 w-6 shrink-0 text-gray-300 dark:text-gray-600" aria-label="Not completed" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Chapter {c.order}</p>
                        <p className="truncate font-semibold text-gray-800 dark:text-gray-100">{c.title}</p>
                        <p className="mt-1 flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400">
                          <span className="flex items-center gap-1">
                            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            {c.videoCount} {c.videoCount === 1 ? "lecture" : "lectures"}
                          </span>
                          {c.durationSeconds > 0 && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {formatDuration(c.durationSeconds)}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <FileQuestion className="h-3.5 w-3.5" aria-hidden="true" />
                            {c.quizCount} {c.quizCount === 1 ? "quiz" : "quizzes"}
                          </span>
                        </p>
                      </div>
                    </Card>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      ) : null}
    </div>
  );
}
