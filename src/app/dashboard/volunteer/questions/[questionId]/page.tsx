"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Send } from "lucide-react";
import { Badge, Button, Card, ErrorState, LoadingState, Modal, Textarea, useToast } from "@/components/ui";
import { questionsApi } from "@/lib/api/endpoints";
import type { QuestionThread } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

function statusBadge(status: QuestionThread["status"]) {
  if (status === "answered") return <Badge>Answered</Badge>;
  if (status === "closed") return <Badge tone="gray">Closed</Badge>;
  return <Badge tone="amber">Open</Badge>;
}

export default function VolunteerQuestionThreadPage() {
  const { questionId } = useParams<{ questionId: string }>();
  const toast = useToast();
  const thread = useApi(() => questionsApi.get(questionId), [questionId]);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!answer.trim()) {
      setError("Write an answer first");
      return;
    }
    setError(null);
    setSending(true);
    const res = await questionsApi.answer(questionId, answer.trim());
    setSending(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    setAnswer("");
    thread.setData(() => res.data);
    toast("Answer sent. The student has been notified.");
  }

  async function onClose() {
    setClosing(true);
    const res = await questionsApi.close(questionId);
    setClosing(false);
    setCloseOpen(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    thread.setData(() => res.data);
    toast("Question closed");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/dashboard/volunteer/questions"
        className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All questions
      </Link>

      {thread.loading ? (
        <LoadingState rows={3} label="Loading question" />
      ) : thread.error || !thread.data ? (
        <ErrorState message={thread.error ?? "Could not load this question"} onRetry={thread.reload} />
      ) : (
        <>
          <Card>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {statusBadge(thread.data.status)}
              {thread.data.subjectName && <Badge tone="gray">{thread.data.subjectName}</Badge>}
            </div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">{thread.data.title}</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {thread.data.studentName ?? "Student"} · {formatDate(thread.data.createdAt, true)}
            </p>
            <p className="mt-4 whitespace-pre-wrap text-gray-700 dark:text-gray-300">{thread.data.body}</p>
          </Card>

          {thread.data.replies.length > 0 && (
            <ol className="space-y-3" aria-label="Replies">
              {thread.data.replies.map((r) => {
                const staff = r.authorRole !== "student";
                return (
                  <li
                    key={r.id}
                    className={`rounded-xl border p-4 ${
                      staff
                        ? "border-primary-200 bg-primary-50 dark:border-primary-350/30 dark:bg-primary-350/10"
                        : "border-gray-200 bg-white dark:border-white/[0.08] dark:bg-[#161b22]"
                    }`}
                  >
                    <p className="mb-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                      {staff ? (r.authorRole === "admin" ? "Admin" : "Volunteer") : thread.data?.studentName ?? "Student"} ·{" "}
                      {formatDate(r.createdAt, true)}
                    </p>
                    <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-100">{r.body}</p>
                  </li>
                );
              })}
            </ol>
          )}

          {thread.data.status !== "closed" ? (
            <Card>
              <form onSubmit={onSubmit} className="space-y-3">
                <Textarea
                  label="Your answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows={5}
                  maxLength={5000}
                  error={error}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" loading={sending} icon={<Send className="h-4 w-4" aria-hidden="true" />}>
                    Send answer
                  </Button>
                  <Button variant="ghost" onClick={() => setCloseOpen(true)} icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}>
                    Close question
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">This question is closed.</p>
          )}
        </>
      )}

      <Modal
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        title="Close this question?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCloseOpen(false)}>
              Cancel
            </Button>
            <Button loading={closing} onClick={onClose}>
              Close question
            </Button>
          </>
        }
      >
        <p className="text-gray-600 dark:text-gray-300">Nobody will be able to reply after it is closed.</p>
      </Modal>
    </div>
  );
}
