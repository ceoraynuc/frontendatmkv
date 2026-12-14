"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileQuestion,
  FileText,
  Image as ImageIcon,
  MessageCircleQuestion,
  PlayCircle,
  ScrollText,
} from "lucide-react";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";
import { Badge, Button, ButtonLink, Card, CardHeader, EmptyState, ErrorState, LoadingState, useToast } from "@/components/ui";
import type { ApiResult } from "@/lib/api";
import { downloadsApi, progressApi, subjectsApi } from "@/lib/api/endpoints";
import type { ChapterContent, ChapterDetail } from "@/lib/api/types";
import { formatBytes, formatDuration } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { useStudyTimer } from "@/lib/useStudyTimer";

async function loadChapter(subjectId: string, order: number): Promise<ApiResult<ChapterDetail>> {
  const subject = await subjectsApi.get(subjectId);
  if (!subject.success) return subject;
  const chapter = subject.data.chapters.find((c) => c.order === order);
  if (!chapter) return { success: false, error: "Chapter not found", status: 404 };
  return subjectsApi.chapter(chapter.id);
}

function ResourceList({ items, onOpen }: { items: ChapterContent[]; onOpen: (item: ChapterContent, inline: boolean) => void }) {
  return (
    <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
      {items.map((item) => {
        const Icon = item.type === "image-note" ? ImageIcon : FileText;
        return (
          <li key={item.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary-700 dark:text-primary-350" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-medium text-gray-800 dark:text-gray-100">{item.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {item.mimeType === "application/pdf" ? "PDF" : "Image"} · {formatBytes(item.sizeBytes)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onOpen(item, true)}
                aria-label={`Preview ${item.title}`}
                icon={<Eye className="h-4 w-4" aria-hidden="true" />}
              >
                Preview
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onOpen(item, false)}
                aria-label={`Download ${item.title}`}
                icon={<Download className="h-4 w-4" aria-hidden="true" />}
              >
                Download
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function ChapterPage() {
  const params = useParams<{ subjectId: string; chapterNumber: string }>();
  const order = Number(params.chapterNumber);
  const toast = useToast();
  const [completing, setCompleting] = useState(false);

  const { data, error, loading, reload, setData } = useApi(
    () => loadChapter(params.subjectId, order),
    [params.subjectId, order],
  );

  useStudyTimer(data?.chapter.id);

  async function openResource(item: ChapterContent, inline: boolean) {
    // Open the tab synchronously so pop-up blockers allow it, then point it at the signed URL.
    const win = inline ? window.open("", "_blank") : null;
    const res = await downloadsApi.link(item.id, inline);
    if (!res.success) {
      win?.close();
      toast(res.error, "error");
      return;
    }
    if (win) {
      win.opener = null;
      win.location.href = res.data.url;
    } else {
      window.location.href = res.data.url;
      toast("Saved — you can open it offline from your Downloads folder");
    }
  }

  async function markComplete() {
    if (!data) return;
    setCompleting(true);
    setData((d) => (d ? { ...d, chapter: { ...d.chapter, completed: true } } : d));
    const res = await progressApi.completeChapter(data.chapter.id);
    setCompleting(false);
    if (res.success) {
      toast("Chapter marked as complete");
    } else {
      setData((d) => (d ? { ...d, chapter: { ...d.chapter, completed: false } } : d));
      toast(res.error, "error");
    }
  }

  const base = `/dashboard/student/subjects/${params.subjectId}`;

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href={base}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline dark:text-primary-350"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {data?.subject.name ?? "Back to subject"}
      </Link>

      {loading && !data ? (
        <LoadingState label="Loading chapter" rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-primary-700 dark:text-primary-350">
                {data.subject.name} · Chapter {data.chapter.order}
              </p>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">{data.chapter.title}</h1>
              {data.chapter.description && (
                <p className="mt-1 text-gray-500 dark:text-gray-400">{data.chapter.description}</p>
              )}
            </div>
            {data.chapter.completed ? (
              <Badge className="self-start px-3 py-1 text-sm sm:self-auto">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Completed
              </Badge>
            ) : (
              <Button
                onClick={markComplete}
                loading={completing}
                icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              >
                Mark chapter complete
              </Button>
            )}
          </div>

          <Card>
            <CardHeader title="Notes" icon={<FileText className="h-5 w-5" aria-hidden="true" />} />
            {data.notes.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No notes for this chapter yet.</p>
            ) : (
              <ResourceList items={data.notes} onOpen={openResource} />
            )}
          </Card>

          <Card>
            <CardHeader title="Book summaries" icon={<ScrollText className="h-5 w-5" aria-hidden="true" />} />
            {data.summaries.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No summaries for this chapter yet.</p>
            ) : (
              <ResourceList items={data.summaries} onOpen={openResource} />
            )}
          </Card>

          <Card>
            <CardHeader title="Video lectures" icon={<PlayCircle className="h-5 w-5" aria-hidden="true" />} />
            {data.videos.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No lectures for this chapter yet.</p>
            ) : (
              <ul className="space-y-6">
                {data.videos.map((v) => (
                  <li key={v.id}>
                    <YouTubeEmbed videoId={v.youtubeId} title={v.title} />
                    <p className="mt-2 font-medium text-gray-800 dark:text-gray-100">
                      {v.title}
                      {v.durationSeconds ? (
                        <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                          {formatDuration(v.durationSeconds)}
                        </span>
                      ) : null}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {data.papers.length > 0 && (
            <Card>
              <CardHeader title="Past and guess papers" icon={<FileText className="h-5 w-5" aria-hidden="true" />} />
              <ResourceList items={data.papers} onOpen={openResource} />
            </Card>
          )}

          <Card>
            <CardHeader title="Chapter quiz" icon={<FileQuestion className="h-5 w-5" aria-hidden="true" />} />
            {data.quizzes.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No quiz for this chapter yet.</p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                {data.quizzes.map((q) => (
                  <li key={q.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-gray-800 dark:text-gray-100">{q.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {q.questionCount} questions
                        {q.durationMinutes ? ` · ${q.durationMinutes} min` : " · No time limit"}
                      </p>
                    </div>
                    <ButtonLink href={`/dashboard/student/quizzes/${q.id}`} size="sm">
                      Take quiz
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Assignments" icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />} />
            <EmptyState title="No assignments yet" description="Assignments for this chapter will show up here." />
          </Card>

          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <MessageCircleQuestion className="h-5 w-5 text-primary-700 dark:text-primary-350" aria-hidden="true" />
              Stuck on something? Ask a volunteer.
            </p>
            <ButtonLink href="/dashboard/student/questions" variant="secondary" size="sm">
              Ask a question
            </ButtonLink>
          </Card>

          <nav className="flex flex-col gap-3 sm:flex-row sm:justify-between" aria-label="Chapter navigation">
            {data.previousChapter ? (
              <ButtonLink
                href={`${base}/${data.previousChapter.order}`}
                variant="ghost"
                icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              >
                Chapter {data.previousChapter.order}: {data.previousChapter.title}
              </ButtonLink>
            ) : (
              <span />
            )}
            {data.nextChapter && (
              <ButtonLink href={`${base}/${data.nextChapter.order}`} variant="ghost">
                Chapter {data.nextChapter.order}: {data.nextChapter.title}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            )}
          </nav>
        </div>
      ) : null}
    </div>
  );
}
