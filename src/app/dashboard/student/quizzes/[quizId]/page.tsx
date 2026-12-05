"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, ListChecks, RotateCcw, Send, Timer } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  ErrorState,
  LoadingState,
  Modal,
  ProgressBar,
  cn,
  fieldClasses,
} from "@/components/ui";
import { quizzesApi } from "@/lib/api/endpoints";
import type { AnswerInput, PublicQuestion, QuizForStudent, StartedAttempt } from "@/lib/api/types";
import { useApi } from "@/lib/useApi";

type Answers = Record<string, { selectedIndex?: number; text?: string }>;

const storageKey = (attemptId: string) => `mkv-quiz-${attemptId}`;

function loadSaved(attemptId: string): Answers {
  try {
    const raw = sessionStorage.getItem(storageKey(attemptId));
    return raw ? (JSON.parse(raw) as Answers) : {};
  } catch {
    return {};
  }
}

function save(attemptId: string, answers: Answers) {
  try {
    sessionStorage.setItem(storageKey(attemptId), JSON.stringify(answers));
  } catch {
    // Storage unavailable: answers stay in memory only.
  }
}

function clearSaved(attemptId: string) {
  try {
    sessionStorage.removeItem(storageKey(attemptId));
  } catch {
    // ignore
  }
}

function isAnswered(q: PublicQuestion, answers: Answers): boolean {
  const a = answers[q.id];
  if (!a) return false;
  return q.type === "short-answer" ? !!a.text?.trim() : a.selectedIndex !== undefined;
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function QuestionView({
  question,
  index,
  total,
  answer,
  onChange,
}: {
  question: PublicQuestion;
  index: number;
  total: number;
  answer: Answers[string] | undefined;
  onChange: (value: Answers[string]) => void;
}) {
  const legend = (
    <legend className="mb-4 text-lg font-semibold text-gray-800 dark:text-gray-100">
      <span className="mb-1 block text-sm font-medium text-gray-500 dark:text-gray-400">
        Question {index + 1} of {total}
        {question.points !== 1 ? ` · ${question.points} points` : ""}
      </span>
      {question.prompt}
    </legend>
  );

  if (question.type === "short-answer") {
    return (
      <fieldset>
        {legend}
        <label htmlFor={`answer-${question.id}`} className="sr-only">
          Your answer
        </label>
        <input
          id={`answer-${question.id}`}
          type="text"
          autoComplete="off"
          maxLength={2000}
          value={answer?.text ?? ""}
          onChange={(e) => onChange({ text: e.target.value })}
          placeholder="Type your answer"
          className={fieldClasses}
        />
      </fieldset>
    );
  }

  return (
    <fieldset>
      {legend}
      <div className="space-y-2">
        {question.options.map((option, i) => {
          const checked = answer?.selectedIndex === i;
          return (
            <label
              key={i}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition",
                checked
                  ? "border-primary-700 bg-primary-50 dark:border-primary-350 dark:bg-primary-350/10"
                  : "border-gray-200 hover:border-primary-300 dark:border-white/[0.08] dark:hover:border-primary-350/40",
              )}
            >
              <input
                type="radio"
                name={`q-${question.id}`}
                value={i}
                checked={checked}
                onChange={() => onChange({ selectedIndex: i })}
                className="h-4 w-4 accent-primary-700 dark:accent-primary-350"
              />
              <span className="text-gray-800 dark:text-gray-100">{option}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function TakeQuiz({ quiz, attempt }: { quiz: QuizForStudent; attempt: StartedAttempt }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>(() => loadSaved(attempt.attemptId));
  const [current, setCurrent] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [announcement, setAnnouncement] = useState("");

  const answersRef = useRef(answers);
  const submittedRef = useRef(false);
  const announced = useRef<Set<number>>(new Set());

  const deadline =
    attempt.durationMinutes > 0 ? new Date(attempt.startedAt).getTime() + attempt.durationMinutes * 60_000 : null;
  const remaining = deadline ? deadline - now : null;

  const submit = useCallback(
    async (auto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      const payload: AnswerInput[] = quiz.questions.map((q) => {
        const a = answersRef.current[q.id];
        return q.type === "short-answer"
          ? { questionId: q.id, text: a?.text ?? null }
          : { questionId: q.id, selectedIndex: a?.selectedIndex ?? null };
      });
      const res = await quizzesApi.submit(quiz.id, payload, attempt.attemptId);
      if (res.success) {
        clearSaved(attempt.attemptId);
        router.push(`/dashboard/student/quizzes/attempts/${res.data.attemptId}`);
        return;
      }
      submittedRef.current = false;
      setSubmitting(false);
      setConfirmOpen(false);
      setSubmitError(auto ? `Time is up, but submitting failed: ${res.error}` : res.error);
    },
    [quiz, attempt.attemptId, router],
  );

  // Countdown: tick every second; announce 5 and 1 minutes left; auto-submit at 0.
  useEffect(() => {
    if (!deadline) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const left = deadline - t;
      for (const mins of [5, 1]) {
        if (left <= mins * 60_000 && left > 0 && !announced.current.has(mins)) {
          announced.current.add(mins);
          setAnnouncement(`${mins} ${mins === 1 ? "minute" : "minutes"} left`);
        }
      }
      if (left <= 0) {
        clearInterval(id);
        void submit(true);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [deadline, submit]);

  function setAnswer(questionId: string, value: Answers[string]) {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: value };
      answersRef.current = next;
      save(attempt.attemptId, next);
      return next;
    });
  }

  const question = quiz.questions[current];
  const answeredCount = quiz.questions.filter((q) => isAnswered(q, answers)).length;
  const unanswered = quiz.questions.length - answeredCount;
  const lowTime = remaining !== null && remaining < 60_000;

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-white/[0.08] dark:bg-[#0d1117]/95 md:mx-0 md:rounded-xl md:border">
        <div className="min-w-0">
          <p className="truncate font-semibold text-gray-800 dark:text-gray-100">{quiz.title}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {answeredCount} of {quiz.questions.length} answered
          </p>
        </div>
        {remaining !== null && (
          <div
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-lg font-semibold",
              lowTime
                ? "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                : "bg-primary-50 text-primary-800 dark:bg-primary-350/10 dark:text-primary-350",
            )}
            aria-label={`Time left ${formatClock(remaining)}`}
          >
            <Timer className="h-5 w-5" aria-hidden="true" />
            <span aria-hidden="true">{formatClock(remaining)}</span>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </div>

      <ProgressBar value={((current + 1) / quiz.questions.length) * 100} label={`Question ${current + 1} of ${quiz.questions.length}`} />

      {submitError && <Alert>{submitError}</Alert>}

      <Card>
        <QuestionView
          key={question.id}
          question={question}
          index={current}
          total={quiz.questions.length}
          answer={answers[question.id]}
          onChange={(v) => setAnswer(question.id, v)}
        />
        <div className="mt-6 flex flex-wrap justify-between gap-2">
          <Button
            variant="ghost"
            disabled={current === 0}
            onClick={() => setCurrent((c) => c - 1)}
            icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            Previous
          </Button>
          {current < quiz.questions.length - 1 ? (
            <Button onClick={() => setCurrent((c) => c + 1)}>
              Next
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button onClick={() => setConfirmOpen(true)} icon={<Send className="h-4 w-4" aria-hidden="true" />}>
              Submit quiz
            </Button>
          )}
        </div>
      </Card>

      <nav aria-label="Question navigator">
        <ol className="flex flex-wrap gap-2">
          {quiz.questions.map((q, i) => {
            const done = isAnswered(q, answers);
            return (
              <li key={q.id}>
                <button
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-label={`Go to question ${i + 1}${done ? ", answered" : ", not answered"}`}
                  aria-current={i === current ? "step" : undefined}
                  className={cn(
                    "h-9 w-9 rounded-lg border text-sm font-medium",
                    i === current && "ring-2 ring-primary-500",
                    done
                      ? "border-primary-700 bg-primary-700 text-white dark:border-primary-350 dark:bg-primary-350 dark:text-gray-900"
                      : "border-gray-300 bg-white text-gray-700 dark:border-white/[0.12] dark:bg-[#161b22] dark:text-gray-300",
                  )}
                >
                  {i + 1}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="flex justify-end">
        <Button variant="secondary" onClick={() => setConfirmOpen(true)} icon={<Send className="h-4 w-4" aria-hidden="true" />}>
          Finish and submit
        </Button>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title="Submit your answers?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Keep working
            </Button>
            <Button onClick={() => void submit()} loading={submitting}>
              Submit
            </Button>
          </>
        }
      >
        <p className="text-gray-600 dark:text-gray-300">
          You answered {answeredCount} of {quiz.questions.length} questions.
          {unanswered > 0 && ` ${unanswered} ${unanswered === 1 ? "question is" : "questions are"} still unanswered and will score 0.`}
        </p>
      </Modal>
    </div>
  );
}

export default function QuizPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const { data: quiz, error, loading, reload } = useApi(() => quizzesApi.get(quizId), [quizId]);
  const [attempt, setAttempt] = useState<StartedAttempt | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  async function start() {
    setStarting(true);
    setStartError(null);
    const res = await quizzesApi.start(quizId);
    setStarting(false);
    if (res.success) setAttempt(res.data);
    else setStartError(res.error);
  }

  return (
    <div className="mx-auto max-w-3xl">
      {!attempt && (
        <Link
          href="/dashboard/student/quizzes"
          className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to quizzes
        </Link>
      )}

      {loading && !quiz ? (
        <LoadingState label="Loading quiz" rows={2} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : quiz && attempt ? (
        quiz.questions.length === 0 ? (
          <ErrorState message="This quiz has no questions yet." />
        ) : (
          <TakeQuiz quiz={quiz} attempt={attempt} />
        )
      ) : quiz ? (
        <Card>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{quiz.title}</h1>
          {quiz.description && <p className="mt-2 text-gray-500 dark:text-gray-400">{quiz.description}</p>}
          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            <li className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:bg-white/[0.04] dark:text-gray-300">
              <ListChecks className="h-4 w-4 text-primary-700 dark:text-primary-350" aria-hidden="true" />
              {quiz.questionCount} questions
            </li>
            <li className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:bg-white/[0.04] dark:text-gray-300">
              <Clock className="h-4 w-4 text-primary-700 dark:text-primary-350" aria-hidden="true" />
              {quiz.durationMinutes ? `${quiz.durationMinutes} minutes` : "No time limit"}
            </li>
            <li className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:bg-white/[0.04] dark:text-gray-300">
              <RotateCcw className="h-4 w-4 text-primary-700 dark:text-primary-350" aria-hidden="true" />
              {quiz.maxAttempts === 0 ? "Unlimited attempts" : `${quiz.attemptsUsed} of ${quiz.maxAttempts} attempts used`}
            </li>
          </ul>
          {quiz.durationMinutes > 0 && (
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              The timer starts when you press Start and keeps running if you leave the page. Your answers are submitted
              automatically when time runs out.
            </p>
          )}
          {startError && (
            <div className="mt-4">
              <Alert>{startError}</Alert>
            </div>
          )}
          <div className="mt-6">
            {quiz.openAttempt ? (
              <Button onClick={start} loading={starting}>
                Resume quiz
              </Button>
            ) : quiz.canAttempt ? (
              <Button onClick={start} loading={starting}>
                Start quiz
              </Button>
            ) : (
              <Alert tone="info">You have used all your attempts for this quiz.</Alert>
            )}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
