"use client";

import { useParams } from "next/navigation";
import { ErrorState, LoadingState, PageHeader } from "@/components/ui";
import { volunteerApi } from "@/lib/api/endpoints";
import { useApi } from "@/lib/useApi";
import { QuizBuilder } from "../QuizBuilder";

export default function EditQuizPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const quiz = useApi(() => volunteerApi.quiz(quizId), [quizId]);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Edit quiz" />
      {quiz.loading ? (
        <LoadingState rows={4} label="Loading quiz" />
      ) : quiz.error || !quiz.data ? (
        <ErrorState message={quiz.error ?? "Could not load this quiz"} onRetry={quiz.reload} />
      ) : (
        <QuizBuilder key={quiz.data.id} initial={quiz.data} />
      )}
    </div>
  );
}
