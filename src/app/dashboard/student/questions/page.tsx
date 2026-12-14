"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircleQuestion, Plus } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Tabs,
  Textarea,
  useToast,
} from "@/components/ui";
import { questionsApi, subjectsApi } from "@/lib/api/endpoints";
import type { QuestionThread } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { useApi } from "@/lib/useApi";

type StatusTab = "all" | "open" | "answered" | "closed";

function statusBadge(status: QuestionThread["status"]) {
  if (status === "answered") return <Badge>Answered</Badge>;
  if (status === "closed") return <Badge tone="gray">Closed</Badge>;
  return <Badge tone="amber">Waiting for answer</Badge>;
}

function AskModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const subjects = useApi(() => subjectsApi.list({ limit: 100 }), []);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await questionsApi.ask({ title: title.trim(), body: body.trim(), subjectId: subjectId || undefined });
    setSaving(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    toast("Question sent to your volunteer");
    router.push(`/dashboard/student/questions/${res.data.id}`);
  }

  return (
    <Modal open={open} onClose={onClose} title="Ask a question">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Input label="Short title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea
          label="Your question"
          required
          maxLength={5000}
          rows={6}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          hint="Explain what you tried and where you got stuck."
        />
        <Select label="Subject (optional)" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
          <option value="">Not about a specific subject</option>
          {subjects.data?.items.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.grade})
            </option>
          ))}
        </Select>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving} disabled={!title.trim() || !body.trim()}>
            Send question
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function QuestionsPage() {
  const [tab, setTab] = useState<StatusTab>("all");
  const [page, setPage] = useState(1);
  const [asking, setAsking] = useState(false);
  const { data, error, loading, reload } = useApi(
    () => questionsApi.list({ status: tab === "all" ? undefined : tab, page }),
    [tab, page],
  );

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="My questions"
        description="Ask a volunteer when you are stuck."
        action={
          <Button onClick={() => setAsking(true)} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            Ask a question
          </Button>
        }
      />

      <Tabs
        label="Question status"
        active={tab}
        onChange={(k) => {
          setTab(k);
          setPage(1);
        }}
        tabs={[
          { key: "all", label: "All" },
          { key: "open", label: "Waiting" },
          { key: "answered", label: "Answered" },
          { key: "closed", label: "Closed" },
        ]}
      />

      <div className="mt-6" role="tabpanel" aria-label={tab}>
        {loading && !data ? (
          <LoadingState label="Loading questions" rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="No questions yet"
            description="Your questions and the volunteers' answers will appear here."
            icon={<MessageCircleQuestion className="h-6 w-6" aria-hidden="true" />}
            action={<Button onClick={() => setAsking(true)}>Ask a question</Button>}
          />
        ) : (
          <>
            <Card className="p-0">
              <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                {data.items.map((q) => (
                  <li key={q.id}>
                    <Link
                      href={`/dashboard/student/questions/${q.id}`}
                      className="flex items-start justify-between gap-3 px-5 py-4 hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-800 dark:text-gray-100">{q.title}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {q.subjectName ? `${q.subjectName} · ` : ""}
                          {q.replyCount} {q.replyCount === 1 ? "reply" : "replies"} · {timeAgo(q.updatedAt)}
                        </p>
                      </div>
                      {statusBadge(q.status)}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          </>
        )}
      </div>

      {asking && <AskModal open={asking} onClose={() => setAsking(false)} />}
    </div>
  );
}
