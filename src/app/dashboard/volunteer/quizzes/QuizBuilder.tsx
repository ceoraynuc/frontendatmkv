"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from "lucide-react";
import { Alert, Button, Card, CardHeader, Checkbox, Input, Select, Textarea, useToast } from "@/components/ui";
import { volunteerApi } from "@/lib/api/endpoints";
import type { EditorQuiz, QuestionType, QuizInput } from "@/lib/api/types";
import { SubjectChapterPicker } from "../SubjectChapterPicker";

interface DraftQuestion {
  key: number;
  type: QuestionType;
  prompt: string;
  options: string[];
  correctIndex: number | null;
  acceptedAnswers: string[];
  explanation: string;
  points: number;
}

let keySeq = 1;

function newQuestion(type: QuestionType = "mcq"): DraftQuestion {
  return {
    key: keySeq++,
    type,
    prompt: "",
    options: type === "mcq" ? ["", ""] : type === "true-false" ? ["True", "False"] : [],
    correctIndex: null,
    acceptedAnswers: type === "short-answer" ? [""] : [],
    explanation: "",
    points: 1,
  };
}

/** ISO string -> value for <input type="datetime-local"> (local time). */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Same rules as parseQuestions on the server. Returns error per question key. */
function validateQuestions(questions: DraftQuestion[]): Record<number, string> {
  const errors: Record<number, string> = {};
  for (const q of questions) {
    if (!q.prompt.trim()) errors[q.key] = "Enter the question";
    else if (q.prompt.length > 2000) errors[q.key] = "The question is too long (2000 characters max)";
    else if (q.points < 0 || q.points > 100) errors[q.key] = "Points must be between 0 and 100";
    else if (q.type === "short-answer") {
      if (!q.acceptedAnswers.some((a) => a.trim())) errors[q.key] = "Add at least one accepted answer";
    } else if (q.type === "mcq") {
      const opts = q.options;
      if (opts.length < 2 || opts.length > 8) errors[q.key] = "Multiple choice needs 2 to 8 options";
      else if (opts.some((o) => !o.trim())) errors[q.key] = "Fill in every option or remove empty ones";
      else if (q.correctIndex === null || q.correctIndex >= opts.length) errors[q.key] = "Mark the correct option";
    } else if (q.correctIndex === null || q.correctIndex > 1) {
      errors[q.key] = "Choose True or False as the correct answer";
    }
  }
  return errors;
}

export function QuizBuilder({ initial }: { initial?: EditorQuiz }) {
  const router = useRouter();
  const toast = useToast();

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [subjectId, setSubjectId] = useState(initial?.subjectId ? String(initial.subjectId) : "");
  const [chapterId, setChapterId] = useState(initial?.chapterId ? String(initial.chapterId) : "");
  const [durationMinutes, setDurationMinutes] = useState(String(initial?.durationMinutes ?? 0));
  const [maxAttempts, setMaxAttempts] = useState(String(initial?.maxAttempts ?? 1));
  const [showAnswers, setShowAnswers] = useState(initial?.showAnswersAfterSubmit ?? true);
  const [availableFrom, setAvailableFrom] = useState(toLocalInput(initial?.availableFrom ?? null));
  const [dueDate, setDueDate] = useState(toLocalInput(initial?.dueDate ?? null));
  const [isPublished, setIsPublished] = useState(initial?.isPublished ?? true);
  const [questions, setQuestions] = useState<DraftQuestion[]>(() =>
    initial?.questions.length
      ? initial.questions.map((q) => ({
          key: keySeq++,
          type: q.type,
          prompt: q.prompt,
          options: q.type === "true-false" ? ["True", "False"] : [...q.options],
          correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : null,
          acceptedAnswers: q.acceptedAnswers.length ? [...q.acceptedAnswers] : q.type === "short-answer" ? [""] : [],
          explanation: q.explanation ?? "",
          points: q.points ?? 1,
        }))
      : [newQuestion()],
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [questionErrors, setQuestionErrors] = useState<Record<number, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const update = (key: number, patch: Partial<DraftQuestion>) =>
    setQuestions((qs) => qs.map((q) => (q.key === key ? { ...q, ...patch } : q)));

  const move = (index: number, delta: number) =>
    setQuestions((qs) => {
      const next = [...qs];
      const target = index + delta;
      if (target < 0 || target >= next.length) return qs;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const changeType = (q: DraftQuestion, type: QuestionType) => {
    const fresh = newQuestion(type);
    update(q.key, {
      type,
      options: type === "mcq" && q.type === "mcq" ? q.options : fresh.options,
      acceptedAnswers: fresh.acceptedAnswers,
      correctIndex: null,
    });
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = "Enter a title";
    if (!subjectId) errs.subject = "Choose a subject";
    const dur = Number(durationMinutes);
    if (!Number.isInteger(dur) || dur < 0 || dur > 600) errs.duration = "Whole minutes from 0 to 600";
    const att = Number(maxAttempts);
    if (!Number.isInteger(att) || att < 0 || att > 100) errs.attempts = "Whole number from 0 to 100";
    const from = fromLocalInput(availableFrom);
    const due = fromLocalInput(dueDate);
    if (from && due && new Date(due) <= new Date(from)) errs.dueDate = "The due date must be after the start date";
    if (questions.length === 0) errs.questions = "Add at least one question";
    if (questions.length > 200) errs.questions = "A quiz can have at most 200 questions";
    const qErrs = validateQuestions(questions);
    setFieldErrors(errs);
    setQuestionErrors(qErrs);
    if (Object.keys(errs).length || Object.keys(qErrs).length) {
      setFormError("Please fix the highlighted fields.");
      return;
    }

    const input: QuizInput = {
      title: title.trim(),
      description: description.trim(),
      subjectId,
      chapterId: chapterId || null,
      durationMinutes: dur,
      maxAttempts: att,
      showAnswersAfterSubmit: showAnswers,
      availableFrom: from,
      dueDate: due,
      isPublished,
      questions: questions.map((q) => ({
        type: q.type,
        prompt: q.prompt.trim(),
        options: q.type === "mcq" ? q.options.map((o) => o.trim()) : q.type === "true-false" ? ["True", "False"] : [],
        correctIndex: q.type === "short-answer" ? undefined : (q.correctIndex ?? undefined),
        acceptedAnswers: q.type === "short-answer" ? q.acceptedAnswers.map((a) => a.trim()).filter(Boolean) : [],
        explanation: q.explanation.trim() || undefined,
        points: q.points,
      })),
    };

    setSaving(true);
    const res = initial ? await volunteerApi.updateQuiz(initial.id, input) : await volunteerApi.createQuiz(input);
    setSaving(false);
    if (!res.success) {
      setFormError(res.error);
      toast(res.error, "error");
      return;
    }
    toast(initial ? "Quiz saved" : "Quiz created");
    router.push("/dashboard/volunteer/quizzes");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {formError && <Alert>{formError}</Alert>}

      <Card className="space-y-4">
        <CardHeader title="Details" />
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} error={fieldErrors.title} />
        <Textarea label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={3} />
        <SubjectChapterPicker
          subjectId={subjectId}
          chapterId={chapterId}
          onSubjectChange={setSubjectId}
          onChapterChange={setChapterId}
          subjectError={fieldErrors.subject}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Time limit (minutes)"
            type="number"
            min={0}
            max={600}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            hint="0 = no time limit"
            error={fieldErrors.duration}
          />
          <Input
            label="Attempts allowed"
            type="number"
            min={0}
            max={100}
            value={maxAttempts}
            onChange={(e) => setMaxAttempts(e.target.value)}
            hint="0 = unlimited"
            error={fieldErrors.attempts}
          />
          <Input label="Available from (optional)" type="datetime-local" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} />
          <Input label="Due date (optional)" type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} error={fieldErrors.dueDate} />
        </div>
        <Checkbox
          label="Show correct answers and explanations after submitting"
          checked={showAnswers}
          onChange={(e) => setShowAnswers(e.target.checked)}
        />
        <Checkbox
          label="Published"
          description="Students can only see published quizzes."
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
        />
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Questions ({questions.length})</h2>
        </div>
        {fieldErrors.questions && <Alert>{fieldErrors.questions}</Alert>}

        {questions.map((q, i) => (
          <Card key={q.key} className="space-y-4" aria-labelledby={`q-${q.key}-title`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id={`q-${q.key}-title`} className="font-semibold text-gray-800 dark:text-gray-100">
                Question {i + 1}
              </h3>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label={`Move question ${i + 1} up`}
                  className="rounded-lg p-2 text-gray-500 hover:bg-primary-50 hover:text-primary-700 disabled:opacity-40 dark:text-gray-400 dark:hover:bg-white/[0.05]"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === questions.length - 1}
                  aria-label={`Move question ${i + 1} down`}
                  className="rounded-lg p-2 text-gray-500 hover:bg-primary-50 hover:text-primary-700 disabled:opacity-40 dark:text-gray-400 dark:hover:bg-white/[0.05]"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setQuestions((qs) => qs.filter((x) => x.key !== q.key))}
                  disabled={questions.length === 1}
                  aria-label={`Delete question ${i + 1}`}
                  className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:text-gray-400 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {questionErrors[q.key] && <Alert>{questionErrors[q.key]}</Alert>}

            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <Select label="Type" value={q.type} onChange={(e) => changeType(q, e.target.value as QuestionType)}>
                <option value="mcq">Multiple choice</option>
                <option value="true-false">True / False</option>
                <option value="short-answer">Short answer</option>
              </Select>
              <Input
                label="Points"
                type="number"
                min={0}
                max={100}
                value={String(q.points)}
                onChange={(e) => update(q.key, { points: Number(e.target.value) || 0 })}
                className="sm:w-24"
              />
            </div>
            <Textarea label="Question" value={q.prompt} onChange={(e) => update(q.key, { prompt: e.target.value })} rows={2} maxLength={2000} />

            {q.type === "mcq" && (
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Options (select the correct one)</legend>
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${q.key}`}
                      checked={q.correctIndex === oi}
                      onChange={() => update(q.key, { correctIndex: oi })}
                      aria-label={`Mark option ${oi + 1} as correct`}
                      className="h-4 w-4 accent-primary-700 dark:accent-primary-350"
                    />
                    <input
                      value={opt}
                      onChange={(e) =>
                        update(q.key, { options: q.options.map((o, j) => (j === oi ? e.target.value : o)) })
                      }
                      maxLength={500}
                      placeholder={`Option ${oi + 1}`}
                      aria-label={`Question ${i + 1} option ${oi + 1}`}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/40 dark:border-white/[0.12] dark:bg-[#0d1117] dark:text-gray-100"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update(q.key, {
                          options: q.options.filter((_, j) => j !== oi),
                          correctIndex:
                            q.correctIndex === null || q.correctIndex === oi
                              ? null
                              : q.correctIndex > oi
                                ? q.correctIndex - 1
                                : q.correctIndex,
                        })
                      }
                      disabled={q.options.length <= 2}
                      aria-label={`Remove option ${oi + 1}`}
                      className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:text-gray-400 dark:hover:bg-red-900/20"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
                {q.options.length < 8 && (
                  <Button variant="ghost" size="sm" onClick={() => update(q.key, { options: [...q.options, ""] })} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
                    Add option
                  </Button>
                )}
              </fieldset>
            )}

            {q.type === "true-false" && (
              <fieldset>
                <legend className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Correct answer</legend>
                <div className="flex gap-6">
                  {["True", "False"].map((label, oi) => (
                    <label key={label} className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-100">
                      <input
                        type="radio"
                        name={`tf-${q.key}`}
                        checked={q.correctIndex === oi}
                        onChange={() => update(q.key, { correctIndex: oi })}
                        className="h-4 w-4 accent-primary-700 dark:accent-primary-350"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {q.type === "short-answer" && (
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                  Accepted answers (not case sensitive)
                </legend>
                {q.acceptedAnswers.map((ans, ai) => (
                  <div key={ai} className="flex items-center gap-2">
                    <input
                      value={ans}
                      onChange={(e) =>
                        update(q.key, { acceptedAnswers: q.acceptedAnswers.map((a, j) => (j === ai ? e.target.value : a)) })
                      }
                      maxLength={500}
                      aria-label={`Question ${i + 1} accepted answer ${ai + 1}`}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/40 dark:border-white/[0.12] dark:bg-[#0d1117] dark:text-gray-100"
                    />
                    <button
                      type="button"
                      onClick={() => update(q.key, { acceptedAnswers: q.acceptedAnswers.filter((_, j) => j !== ai) })}
                      disabled={q.acceptedAnswers.length <= 1}
                      aria-label={`Remove accepted answer ${ai + 1}`}
                      className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:text-gray-400 dark:hover:bg-red-900/20"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
                <Button variant="ghost" size="sm" onClick={() => update(q.key, { acceptedAnswers: [...q.acceptedAnswers, ""] })} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
                  Add accepted answer
                </Button>
              </fieldset>
            )}

            <Textarea
              label="Explanation (shown after submitting, optional)"
              value={q.explanation}
              onChange={(e) => update(q.key, { explanation: e.target.value })}
              rows={2}
              maxLength={2000}
            />
          </Card>
        ))}

        <Button
          variant="secondary"
          onClick={() => setQuestions((qs) => [...qs, newQuestion()])}
          disabled={questions.length >= 200}
          icon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Add question
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-gray-200 pt-4 dark:border-white/[0.08]">
        <Button type="submit" loading={saving} icon={<Save className="h-4 w-4" aria-hidden="true" />}>
          {initial ? "Save changes" : "Create quiz"}
        </Button>
        <Button variant="ghost" onClick={() => router.push("/dashboard/volunteer/quizzes")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
