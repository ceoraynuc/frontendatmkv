"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { Badge, Button, ButtonLink, Card, ErrorState, LoadingState, ProgressBar } from "@/components/ui";
import { quizzesApi } from "@/lib/api/endpoints";
import type { QuizResult } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

function ScoreRing({ percent }: { percent: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32" role="img" aria-label={`Score ${percent} percent`}>
      <circle cx="60" cy="60" r={r} className="fill-none stroke-gray-100 dark:stroke-white/[0.08]" strokeWidth="12" />
      <circle
        cx="60"
        cy="60"
        r={r}
        className="fill-none stroke-primary-700 dark:stroke-primary-350"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - percent / 100)}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="68" textAnchor="middle" className="fill-gray-800 text-2xl font-bold dark:fill-gray-100">
        {percent}%
      </text>
    </svg>
  );
}

function answerText(q: QuizResult["questions"][number]): string {
  if (q.type === "short-answer") return q.text?.trim() ? q.text : "No answer";
  return q.selectedIndex !== null && q.options[q.selectedIndex] !== undefined ? q.options[q.selectedIndex] : "No answer";
}

export default function QuizResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);
  const { data, error, loading, reload } = useApi(() => quizzesApi.attempt(attemptId), [attemptId]);

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard/student/quizzes"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to quizzes
      </Link>

      {loading && !data ? (
        <LoadingState label="Loading result" rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <div className="space-y-6">
          <Card className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <ScoreRing percent={data.percent} />
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{data.quizTitle}</h1>
              <p className="mt-1 text-gray-500 dark:text-gray-400">
                You scored {data.score} out of {data.maxScore}. Attempt {data.attemptNumber}
                {data.maxAttempts ? ` of ${data.maxAttempts}` : ""} · {formatDate(data.submittedAt, true)}
              </p>
              {data.timedOut && (
                <Badge tone="amber" className="mt-2">
                  Time ran out before submission
                </Badge>
              )}
              <ProgressBar value={data.percent} className="mt-4" label="Score" />
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                {data.canRetry && (
                  <Button
                    loading={retrying}
                    onClick={() => {
                      setRetrying(true);
                      router.push(`/dashboard/student/quizzes/${data.quizId}`);
                    }}
                    icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                  >
                    Try again
                  </Button>
                )}
                <ButtonLink href="/dashboard/student/quizzes/history" variant="secondary">
                  Quiz history
                </ButtonLink>
              </div>
            </div>
          </Card>

          <section aria-labelledby="answers-heading">
            <h2 id="answers-heading" className="mb-3 text-lg font-semibold text-gray-800 dark:text-gray-100">
              Your answers
            </h2>
            {!data.showAnswers && (
              <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
                Correct answers are hidden for this quiz.
              </p>
            )}
            <ol className="space-y-3">
              {data.questions.map((q, i) => (
                <li key={q.id}>
                  <Card>
                    <div className="flex items-start gap-3">
                      {q.isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary-700 dark:text-primary-350" aria-label="Correct" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-label="Incorrect" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-800 dark:text-gray-100">
                          {i + 1}. {q.prompt}
                        </p>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                          Your answer: <span className="font-medium">{answerText(q)}</span>
                        </p>
                        {data.showAnswers && !q.isCorrect && (
                          <p className="mt-1 text-sm text-primary-800 dark:text-primary-350">
                            Correct answer:{" "}
                            <span className="font-medium">
                              {q.type === "short-answer"
                                ? (q.acceptedAnswers ?? []).join(" / ")
                                : q.correctIndex !== null && q.correctIndex !== undefined
                                  ? q.options[q.correctIndex]
                                  : "—"}
                            </span>
                          </p>
                        )}
                        {data.showAnswers && q.explanation && (
                          <p className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600 dark:bg-white/[0.04] dark:text-gray-300">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ol>
          </section>
        </div>
      ) : null}
    </div>
  );
}
