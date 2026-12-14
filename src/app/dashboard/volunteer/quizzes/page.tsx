"use client";

import Link from "next/link";
import { useState } from "react";
import { FileQuestion, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  useToast,
} from "@/components/ui";
import { volunteerApi } from "@/lib/api/endpoints";
import type { VolunteerQuizListItem } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

export default function VolunteerQuizzesPage() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const list = useApi(() => volunteerApi.quizzes({ page, limit: 10 }), [page]);
  const [toDelete, setToDelete] = useState<VolunteerQuizListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const res = await volunteerApi.deleteQuiz(toDelete.id);
    setDeleting(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast("Quiz deleted");
    setToDelete(null);
    list.reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My quizzes"
        description="Create quizzes for your subjects. You can only edit quizzes you created."
        action={
          <ButtonLink href="/dashboard/volunteer/quizzes/new" icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            New quiz
          </ButtonLink>
        }
      />

      {list.loading ? (
        <LoadingState rows={3} label="Loading quizzes" />
      ) : list.error || !list.data ? (
        <ErrorState message={list.error ?? "Could not load quizzes"} onRetry={list.reload} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title="No quizzes yet"
          description="Build your first quiz with multiple choice, true/false or short answer questions."
          icon={<FileQuestion className="h-6 w-6" aria-hidden="true" />}
          action={<ButtonLink href="/dashboard/volunteer/quizzes/new">Create a quiz</ButtonLink>}
        />
      ) : (
        <Card className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-gray-200 text-gray-500 dark:border-white/[0.08] dark:text-gray-400">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Quiz</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 font-medium">Questions</th>
                  <th scope="col" className="px-5 py-3 font-medium">Attempts</th>
                  <th scope="col" className="px-5 py-3 font-medium">Avg score</th>
                  <th scope="col" className="px-5 py-3 font-medium">Updated</th>
                  <th scope="col" className="px-5 py-3 font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                {list.data.items.map((q) => (
                  <tr key={q.id}>
                    <td className="px-5 py-3">
                      <Link href={`/dashboard/volunteer/quizzes/${q.id}`} className="font-medium text-gray-800 hover:text-primary-700 dark:text-gray-100 dark:hover:text-primary-350">
                        {q.title}
                      </Link>
                      <p className="text-gray-500 dark:text-gray-400">{q.subjectName ?? "—"}</p>
                    </td>
                    <td className="px-5 py-3">{q.isPublished ? <Badge>Published</Badge> : <Badge tone="gray">Draft</Badge>}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{q.questionCount}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{q.attempts}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{q.averageScore === null ? "—" : `${q.averageScore}%`}</td>
                    <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{formatDate(q.updatedAt)}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Link
                          href={`/dashboard/volunteer/quizzes/${q.id}`}
                          aria-label={`Edit ${q.title}`}
                          className="rounded-lg p-2 text-gray-500 hover:bg-primary-50 hover:text-primary-700 dark:text-gray-400 dark:hover:bg-white/[0.05] dark:hover:text-primary-350"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setToDelete(q)}
                          aria-label={`Delete ${q.title}`}
                          className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-4">
            <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />
          </div>
        </Card>
      )}

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete quiz?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={confirmDelete}>
              Delete quiz
            </Button>
          </>
        }
      >
        <p className="text-gray-600 dark:text-gray-300">
          &quot;{toDelete?.title}&quot; will be deleted. Students will no longer see it. Past results stay in their history.
        </p>
      </Modal>
    </div>
  );
}
