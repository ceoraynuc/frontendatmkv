"use client";

import Link from "next/link";
import { Activity, BookOpen, FileCheck, FileQuestion, GraduationCap, HandHeart, Trophy, Users } from "lucide-react";
import { Card, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader, ProgressBar, StatTile } from "@/components/ui";
import { adminApi } from "@/lib/api/endpoints";
import { useApi } from "@/lib/useApi";

/** Simple accessible vertical bar chart (no chart library). */
function BarChart({
  data,
  label,
  valueSuffix = "",
  max,
}: {
  data: { label: string; value: number }[];
  label: string;
  valueSuffix?: string;
  max?: number;
}) {
  const top = Math.max(max ?? 0, ...data.map((d) => d.value), 1);
  return (
    <figure>
      <div className="flex h-40 items-end gap-1" role="img" aria-label={label}>
        {data.map((d) => (
          <div key={d.label} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
            <div
              className="w-full rounded-t bg-primary-700 transition-colors group-hover:bg-primary-500 dark:bg-primary-350"
              style={{ height: `${Math.max((d.value / top) * 100, d.value > 0 ? 2 : 0)}%` }}
              title={`${d.label}: ${d.value}${valueSuffix}`}
            />
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        <table>
          <caption>{label}</caption>
          <tbody>
            {data.map((d) => (
              <tr key={d.label}>
                <th scope="row">{d.label}</th>
                <td>
                  {d.value}
                  {valueSuffix}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

function lastNDays(n: number, counts: { day: string; count: number }[]) {
  const map = new Map(counts.map((c) => [c.day, c.count]));
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.now() - (n - 1 - i) * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    return { label: key, value: map.get(key) ?? 0 };
  });
}

export default function AdminHomePage() {
  const { data, error, loading, reload } = useApi(() => adminApi.analytics(), []);

  return (
    <div className="space-y-6">
      <PageHeader title="Admin dashboard" description="Platform activity at a glance." />

      {loading ? (
        <LoadingState rows={3} label="Loading analytics" />
      ) : error || !data ? (
        <ErrorState message={error ?? "Could not load analytics"} onRetry={reload} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Students" value={data.totals.students} icon={<GraduationCap className="h-5 w-5" aria-hidden="true" />} />
            <StatTile label="Volunteers" value={data.totals.volunteers} icon={<HandHeart className="h-5 w-5" aria-hidden="true" />} />
            <StatTile
              label="Active users"
              value={data.activeUsers.last7Days}
              hint={`${data.activeUsers.last30Days} in the last 30 days`}
              icon={<Activity className="h-5 w-5" aria-hidden="true" />}
            />
            <Link href="/dashboard/admin/content" className="block rounded-xl focus-visible:outline-2">
              <StatTile
                label="Pending content"
                value={data.totals.pendingContent}
                hint="Waiting for review"
                icon={<FileCheck className="h-5 w-5" aria-hidden="true" />}
              />
            </Link>
            <StatTile label="Subjects" value={data.totals.subjects} icon={<BookOpen className="h-5 w-5" aria-hidden="true" />} />
            <StatTile label="Quizzes" value={data.totals.quizzes} icon={<FileQuestion className="h-5 w-5" aria-hidden="true" />} />
            <StatTile
              label="Quiz completion rate"
              value={`${data.quizzes.completionRate}%`}
              hint={`${data.quizzes.attemptsSubmitted} of ${data.quizzes.attemptsStarted} attempts submitted`}
              icon={<Users className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Average quiz score"
              value={data.quizzes.averageScore === null ? "—" : `${data.quizzes.averageScore}%`}
              icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Sign-ups" description="New accounts per day, last 30 days" />
              <BarChart data={lastNDays(30, data.signupsLast30Days)} label="New sign-ups per day over the last 30 days" />
              <div className="mt-2 flex justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>30 days ago</span>
                <span>Today</span>
              </div>
            </Card>

            <Card>
              <CardHeader title="Average score by subject" />
              {data.averageScoreBySubject.length === 0 ? (
                <EmptyState title="No quiz attempts yet" />
              ) : (
                <div className="space-y-4">
                  {data.averageScoreBySubject.map((s) => (
                    <ProgressBar key={s.subjectId} value={s.averageScore} label={`${s.name} (${s.attempts} attempts)`} showValue />
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card>
            <CardHeader title="Popular subjects" description="By chapters completed" />
            {data.popularSubjects.length === 0 ? (
              <EmptyState title="No completed chapters yet" />
            ) : (
              <ol className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                {data.popularSubjects.map((s, i) => (
                  <li key={s.subjectId} className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-50 text-sm font-semibold text-primary-700 dark:bg-white/[0.06] dark:text-primary-350">
                        {i + 1}
                      </span>
                      <span className="text-gray-800 dark:text-gray-100">{s.name}</span>
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">{s.completions} completions</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
