"use client";

import Link from "next/link";
import { BarChart3, BookOpen, Clock, Flame, Trophy } from "lucide-react";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  ProgressBar,
  StatTile,
} from "@/components/ui";
import { progressApi } from "@/lib/api/endpoints";
import type { Progress } from "@/lib/api/types";
import { formatDate, formatDuration } from "@/lib/format";
import { useApi } from "@/lib/useApi";

/** Last 14 UTC days with seconds studied (0 for days without activity). */
function lastDays(history: Progress["history"], days = 14) {
  const byDay = new Map(history.map((h) => [h.day, h.seconds]));
  const out: { day: string; seconds: number }[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    out.push({ day: key, seconds: byDay.get(key) ?? 0 });
  }
  return out;
}

function StudyChart({ history }: { history: Progress["history"] }) {
  const days = lastDays(history);
  const max = Math.max(...days.map((d) => d.seconds), 60);
  const label = (day: string) =>
    new Date(day + "T00:00:00Z").toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <figure>
      <div className="flex h-40 items-end gap-1.5" aria-hidden="true">
        {days.map((d) => (
          <div key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${label(d.day)}: ${formatDuration(d.seconds)}`}>
            <div
              className="w-full rounded-t bg-primary-700 dark:bg-primary-350"
              style={{ height: `${d.seconds ? Math.max(4, (d.seconds / max) * 100) : 0}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-gray-500 dark:text-gray-400" aria-hidden="true">
        <span>{label(days[0].day)}</span>
        <span>Today</span>
      </div>
      <figcaption className="sr-only">Study time for each of the last 14 days</figcaption>
      <table className="sr-only">
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Time studied</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{label(d.day)}</td>
              <td>{formatDuration(d.seconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export default function ProgressPage() {
  const { data, error, loading, reload } = useApi(() => progressApi.get(), []);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="My progress" description="Chapters, quiz scores and study time." />

      {loading && !data ? (
        <LoadingState label="Loading progress" rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Overall progress"
              value={`${data.summary.overallPercent}%`}
              hint={`${data.summary.chaptersCompleted}/${data.summary.chaptersTotal} chapters`}
              icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Day streak"
              value={data.streak.current}
              hint={`Longest: ${data.streak.longest}`}
              icon={<Flame className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Average score"
              value={data.summary.averageScore === null ? "—" : `${data.summary.averageScore}%`}
              hint={`${data.summary.quizzesTaken} quizzes`}
              icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Time studied"
              value={formatDuration(data.timeSpent.totalSeconds)}
              hint={`${formatDuration(data.timeSpent.last7DaysSeconds)} this week`}
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Subjects" icon={<BookOpen className="h-5 w-5" aria-hidden="true" />} />
              {data.subjects.length === 0 ? (
                <EmptyState title="No subjects yet" />
              ) : (
                <ul className="space-y-4">
                  {data.subjects.map((s) => (
                    <li key={s.subjectId}>
                      <Link href={`/dashboard/student/subjects/${s.subjectId}`} className="block">
                        <ProgressBar value={s.percent} label={`${s.name} (${s.done}/${s.total})`} showValue />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title="Study time" description="Last 14 days" icon={<Clock className="h-5 w-5" aria-hidden="true" />} />
              <StudyChart history={data.history} />
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Quiz scores"
              icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
              action={
                <Link
                  href="/dashboard/student/quizzes/history"
                  className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
                >
                  Full history
                </Link>
              }
            />
            {data.quizScores.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No quizzes taken yet.</p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                {data.quizScores.slice(0, 10).map((q) => (
                  <li key={q.attemptId} className="flex items-center justify-between gap-3 py-3">
                    <Link
                      href={`/dashboard/student/quizzes/attempts/${q.attemptId}`}
                      className="min-w-0 hover:text-primary-700 dark:hover:text-primary-350"
                    >
                      <p className="truncate font-medium text-gray-800 dark:text-gray-100">{q.quizTitle}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(q.submittedAt)}</p>
                    </Link>
                    <Badge tone={q.percent >= 50 ? "green" : "red"}>{q.percent}%</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
