"use client";

import Link from "next/link";
import { BarChart3, BookOpen, Clock, Flame, PlayCircle, Trophy, FileQuestion } from "lucide-react";
import { AnnouncementsCard } from "@/app/components/AnnouncementsCard";
import {
  Badge,
  ButtonLink,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  ProgressBar,
  StatTile,
} from "@/components/ui";
import { studentApi } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth";
import { formatDate, formatDuration } from "@/lib/format";
import { useApi } from "@/lib/useApi";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function StudentHomePage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi(() => studentApi.dashboard(), []);

  const firstName = (data?.user?.name ?? user?.name ?? "").split(" ")[0];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        description="Here is where you left off."
      />

      {loading && !data ? (
        <LoadingState label="Loading your dashboard" rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatTile
              label="Day streak"
              value={data.streak.current}
              hint={`Best: ${data.streak.longest}`}
              icon={<Flame className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Overall progress"
              value={`${data.overallProgress.overallPercent}%`}
              hint={`${data.overallProgress.chaptersCompleted}/${data.overallProgress.chaptersTotal} chapters`}
              icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Quizzes taken"
              value={data.overallProgress.quizzesTaken}
              icon={<FileQuestion className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Average score"
              value={data.overallProgress.averageScore === null ? "—" : `${data.overallProgress.averageScore}%`}
              icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Time this week"
              value={formatDuration(data.timeSpent.last7DaysSeconds)}
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
            />
          </div>

          {data.continueChapter && data.continueChapter.subjectId && (
            <Card className="flex flex-col gap-4 border-primary-200 bg-primary-50 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <PlayCircle className="h-8 w-8 shrink-0 text-primary-700 dark:text-primary-350" aria-hidden="true" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Continue learning</p>
                  <p className="font-semibold text-gray-800 dark:text-gray-100">
                    {data.continueChapter.subjectName}: Chapter {data.continueChapter.order} — {data.continueChapter.title}
                  </p>
                </div>
              </div>
              <ButtonLink
                href={`/dashboard/student/subjects/${data.continueChapter.subjectId}/${data.continueChapter.order}`}
              >
                Resume
              </ButtonLink>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title="My subjects"
                icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
                action={
                  <Link
                    href="/dashboard/student/subjects"
                    className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
                  >
                    View all
                  </Link>
                }
              />
              {data.subjects.length === 0 ? (
                <EmptyState title="No subjects yet" description="Subjects will appear here once they are published." />
              ) : (
                <ul className="space-y-4">
                  {data.subjects.map((s) => (
                    <li key={s.subjectId}>
                      <Link href={`/dashboard/student/subjects/${s.subjectId}`} className="block rounded-lg hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                        <ProgressBar value={s.percent} label={`${s.name} (${s.done}/${s.total})`} showValue />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <AnnouncementsCard />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Upcoming quizzes"
                icon={<FileQuestion className="h-5 w-5" aria-hidden="true" />}
                action={
                  <Link
                    href="/dashboard/student/quizzes"
                    className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
                  >
                    All quizzes
                  </Link>
                }
              />
              {data.upcomingQuizzes.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No quizzes waiting for you.</p>
              ) : (
                <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                  {data.upcomingQuizzes.map((q) => (
                    <li key={q.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-800 dark:text-gray-100">{q.title}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {q.subjectName}
                          {q.dueDate ? ` · Due ${formatDate(q.dueDate)}` : ""}
                        </p>
                      </div>
                      <Link
                        href={`/dashboard/student/quizzes/${q.id}`}
                        aria-label={`Open quiz ${q.title}`}
                        className="shrink-0 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
                      >
                        Open
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title="Recent scores" icon={<Trophy className="h-5 w-5" aria-hidden="true" />} />
              {data.recentScores.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Take a quiz to see your scores here.</p>
              ) : (
                <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                  {data.recentScores.map((s) => (
                    <li key={s.attemptId} className="flex items-center justify-between gap-3 py-3">
                      <Link
                        href={`/dashboard/student/quizzes/attempts/${s.attemptId}`}
                        className="min-w-0 truncate font-medium text-gray-800 hover:text-primary-700 dark:text-gray-100 dark:hover:text-primary-350"
                      >
                        {s.quizTitle}
                      </Link>
                      <Badge tone={s.percent >= 50 ? "green" : "red"}>
                        {s.score}/{s.maxScore} ({s.percent}%)
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
