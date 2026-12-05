"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { Alert, Badge, Button, Card, ErrorState, LoadingState, Textarea, cn, useToast } from "@/components/ui";
import { questionsApi } from "@/lib/api/endpoints";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

export default function QuestionThreadPage() {
  const { questionId } = useParams<{ questionId: string }>();
  const toast = useToast();
  const { data, error, loading, reload, setData } = useApi(() => questionsApi.get(questionId), [questionId]);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setFormError(null);
    const res = await questionsApi.reply(questionId, reply.trim());
    setSending(false);
    if (!res.success) {
      setFormError(res.error);
      return;
    }
    setReply("");
    setData(() => res.data);
  }

  async function close() {
    setClosing(true);
    const res = await questionsApi.close(questionId);
    setClosing(false);
    if (res.success) {
      setData(() => res.data);
      toast("Question closed");
    } else toast(res.error, "error");
  }

  const statusLabel =
    data?.status === "answered" ? <Badge>Answered</Badge> : data?.status === "closed" ? <Badge tone="gray">Closed</Badge> : <Badge tone="amber">Waiting for answer</Badge>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard/student/questions"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        My questions
      </Link>

      {loading && !data ? (
        <LoadingState label="Loading question" rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <div className="space-y-4">
          <Card>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {data.subjectName ? `${data.subjectName} · ` : ""}Asked {formatDate(data.createdAt, true)}
              </p>
              {statusLabel}
            </div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">{data.title}</h1>
            <p className="mt-3 whitespace-pre-wrap text-gray-700 dark:text-gray-300">{data.body}</p>
          </Card>

          <section aria-label="Replies" className="space-y-3">
            {data.replies.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No answer yet. A volunteer will reply soon — you will get a notification.
              </p>
            ) : (
              data.replies.map((r) => {
                const mine = r.authorRole === "student";
                return (
                  <div
                    key={r.id}
                    className={cn(
                      "rounded-xl border p-4",
                      mine
                        ? "ml-8 border-gray-200 bg-white dark:border-white/[0.08] dark:bg-[#161b22]"
                        : "mr-8 border-primary-200 bg-primary-50 dark:border-primary-350/30 dark:bg-primary-350/10",
                    )}
                  >
                    <p className="mb-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                      {mine ? "You" : r.authorRole === "admin" ? "Admin" : data.volunteerName ?? "Volunteer"} ·{" "}
                      {formatDate(r.createdAt, true)}
                    </p>
                    <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-100">{r.body}</p>
                  </div>
                );
              })
            )}
          </section>

          {data.status === "closed" ? (
            <Alert tone="info">
              <span className="inline-flex items-center gap-2">
                <Lock className="h-4 w-4" aria-hidden="true" />
                This question is closed.
              </span>
            </Alert>
          ) : (
            <Card>
              <form onSubmit={sendReply} className="space-y-3">
                {formError && <Alert>{formError}</Alert>}
                <Textarea
                  label="Add a follow-up"
                  rows={4}
                  maxLength={5000}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                />
                <div className="flex flex-wrap justify-between gap-2">
                  <Button variant="ghost" onClick={close} loading={closing}>
                    Close question
                  </Button>
                  <Button type="submit" loading={sending} disabled={!reply.trim()}>
                    Send reply
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      ) : null}
    </div>
  );
}
