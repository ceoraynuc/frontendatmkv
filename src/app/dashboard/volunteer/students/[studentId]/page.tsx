"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, Clock, Flame, Trophy } from "lucide-react";
import { Card, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader, ProgressBar, StatTile } from "@/components/ui";
import { volunteerApi } from "@/lib/api/endpoints";
import { formatDate, formatDuration } from "@/lib/format";
import { useApi } from "@/lib/useApi";

export default function StudentProgressPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const res = useApi(() => volunteerApi.studentProgress(studentId), [studentId]);

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/volunteer/students"
        className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All students
      </Link>

      {res.loading ? (
        <LoadingState rows={3} label="Loading student progress" />
      ) : res.error || !res.data ? (
        <ErrorState message={res.error ?? "Could not load this student"} onRetry={res.reload} />
      ) : (
        <>
          <PageHeader
            title={res.data.student.name}
            description={`${res.data.student.email}${res.data.student.grade ? ` · Class ${res.data.student.grade}` : ""}`}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Overall progress"
              value={`${res.data.progress.summary.overallPercent}%`}
              hint={`${res.data.progress.summary.chaptersCompleted} of ${res.data.progress.summary.chaptersTotal} chapters`}
              icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Day streak"
              value={res.data.progress.streak.current}
              hint={`Longest: ${res.data.progress.streak.longest}`}
              icon={<Flame className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Time spent"
              value={formatDuration(res.data.progress.timeSpent.totalSeconds)}
              hint={`${formatDuration(res.data.progress.timeSpent.last7DaysSeconds)} this week`}
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Average score"
              value={res.data.progress.summary.averageScore === null ? "—" : `${res.data.progress.summary.averageScore}%`}
              hint={`${res.data.progress.summary.quizzesTaken} quizzes taken`}
              icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Subjects" />
              {res.data.progress.subjects.length === 0 ? (
                <EmptyState title="No subjects yet" />
              ) : (
                <div className="space-y-4">
                  {res.data.progress.subjects.map((s) => (
                    <ProgressBar key={s.subjectId} value={s.percent} label={`${s.name} (${s.done}/${s.total})`} showValue />
                  ))}
                </div>
              )}
            </Card>
            <Card>
              <CardHeader title="Recent quiz scores" />
              {res.data.progress.quizScores.length === 0 ? (
                <EmptyState title="No quizzes taken yet" />
              ) : (
                <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                  {res.data.progress.quizScores.slice(0, 10).map((q) => (
                    <li key={q.attemptId} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0">
                        <span className="block truncate text-gray-800 dark:text-gray-100">{q.quizTitle}</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(q.submittedAt)}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-primary-700 dark:text-primary-350">
                        {q.score}/{q.maxScore} ({q.percent}%)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
