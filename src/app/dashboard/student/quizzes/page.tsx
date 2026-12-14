"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, Clock, FileQuestion, History, ListChecks } from "lucide-react";
import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Tabs,
} from "@/components/ui";
import { quizzesApi } from "@/lib/api/endpoints";
import type { QuizSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

type TabKey = "available" | "upcoming" | "completed";

const EMPTY: Record<TabKey, string> = {
  available: "No quizzes are open right now.",
  upcoming: "No upcoming quizzes are scheduled.",
  completed: "You have not finished any quizzes yet.",
};

function QuizCard({ quiz, tab }: { quiz: QuizSummary; tab: TabKey }) {
  const attemptsLabel = quiz.maxAttempts === 0 ? "Unlimited attempts" : `${quiz.attemptsUsed}/${quiz.maxAttempts} attempts`;
  return (
    <Card className="flex h-full flex-col">
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-primary-700 dark:text-primary-350">{quiz.subjectName}</p>
        {quiz.bestPercent !== null && <Badge>Best {quiz.bestPercent}%</Badge>}
      </div>
      <h2 className="font-semibold text-gray-800 dark:text-gray-100">{quiz.title}</h2>
      {quiz.description && <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">{quiz.description}</p>}
      <ul className="mt-3 flex-1 space-y-1 text-xs text-gray-500 dark:text-gray-400">
        <li className="flex items-center gap-1.5">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          {quiz.questionCount} questions · {attemptsLabel}
        </li>
        <li className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {quiz.durationMinutes ? `${quiz.durationMinutes} minutes` : "No time limit"}
        </li>
        {tab === "upcoming" && quiz.availableFrom && (
          <li className="flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            Opens {formatDate(quiz.availableFrom, true)}
          </li>
        )}
        {quiz.dueDate && (
          <li className="flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            Due {formatDate(quiz.dueDate, true)}
          </li>
        )}
      </ul>
      {tab === "available" && (
        <ButtonLink href={`/dashboard/student/quizzes/${quiz.id}`} className="mt-4" size="sm">
          {quiz.attemptsUsed > 0 ? "Try again" : "Start quiz"}
        </ButtonLink>
      )}
      {tab === "completed" && quiz.lastAttemptAt && (
        <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">Last attempt {formatDate(quiz.lastAttemptAt)}</p>
      )}
    </Card>
  );
}

export default function QuizzesPage() {
  const [tab, setTab] = useState<TabKey>("available");
  const { data, error, loading, reload } = useApi(() => quizzesApi.list(), []);

  const items = data?.[tab] ?? [];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Quizzes"
        description="Test what you have learned."
        action={
          <Link
            href="/dashboard/student/quizzes/history"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            Quiz history
          </Link>
        }
      />

      <Tabs
        label="Quiz lists"
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "available", label: "Available", count: data?.available.length },
          { key: "upcoming", label: "Upcoming", count: data?.upcoming.length },
          { key: "completed", label: "Completed", count: data?.completed.length },
        ]}
      />

      <div className="mt-6" role="tabpanel" aria-label={tab}>
        {loading && !data ? (
          <LoadingState label="Loading quizzes" rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState title="Nothing here" description={EMPTY[tab]} icon={<FileQuestion className="h-6 w-6" aria-hidden="true" />} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((q) => (
              <li key={q.id}>
                <QuizCard quiz={q} tab={tab} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
