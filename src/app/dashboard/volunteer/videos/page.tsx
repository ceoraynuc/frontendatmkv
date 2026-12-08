"use client";

import { useState, type FormEvent } from "react";
import { PlayCircle, Trash2 } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  useToast,
} from "@/components/ui";
import { subjectsApi, volunteerApi } from "@/lib/api/endpoints";
import type { Video } from "@/lib/api/types";
import { formatDuration } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { SubjectChapterPicker } from "../SubjectChapterPicker";

const YOUTUBE_RE = /^(https?:\/\/)?((www|m|music)\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\/.+|^[A-Za-z0-9_-]{11}$/;

export default function VolunteerVideosPage() {
  const toast = useToast();
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toRemove, setToRemove] = useState<Video | null>(null);
  const [removing, setRemoving] = useState(false);

  const chapter = useApi(
    () => (chapterId ? subjectsApi.chapter(chapterId) : Promise.resolve({ success: true as const, data: null })),
    [chapterId],
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next: Record<string, string> = {};
    if (!chapterId) next.chapter = "Choose a chapter";
    if (!YOUTUBE_RE.test(url.trim())) next.url = "Paste a YouTube link, e.g. https://youtu.be/...";
    if (!title.trim()) next.title = "Enter a title";
    const mins = minutes.trim() ? Number(minutes) : undefined;
    if (mins !== undefined && (!Number.isFinite(mins) || mins < 0 || mins > 1440)) next.minutes = "Enter minutes between 0 and 1440";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const res = await volunteerApi.addVideo(chapterId, {
      url: url.trim(),
      title: title.trim(),
      durationSeconds: mins !== undefined ? Math.round(mins * 60) : undefined,
    });
    setSaving(false);
    if (!res.success) {
      setFormError(res.error);
      toast(res.error, "error");
      return;
    }
    toast("Video added to the chapter");
    setUrl("");
    setTitle("");
    setMinutes("");
    chapter.reload();
  }

  async function confirmRemove() {
    if (!toRemove) return;
    setRemoving(true);
    const res = await volunteerApi.removeVideo(chapterId, toRemove.id);
    setRemoving(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast("Video removed");
    setToRemove(null);
    chapter.reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Lecture videos" description="Add YouTube lectures to a chapter. Students are notified when a video is added." />

      <Card>
        <CardHeader title="Add a video" icon={<PlayCircle className="h-5 w-5" aria-hidden="true" />} />
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {formError && <Alert>{formError}</Alert>}
          <SubjectChapterPicker
            subjectId={subjectId}
            chapterId={chapterId}
            onSubjectChange={setSubjectId}
            onChapterChange={setChapterId}
            chapterRequired
            chapterLabel="Chapter"
            chapterError={errors.chapter}
          />
          <Input label="YouTube URL" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." error={errors.url} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} error={errors.title} />
            <Input
              label="Length in minutes (optional)"
              type="number"
              min={0}
              max={1440}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              error={errors.minutes}
            />
          </div>
          <Button type="submit" loading={saving} icon={<PlayCircle className="h-4 w-4" aria-hidden="true" />}>
            Add video
          </Button>
        </form>
      </Card>

      {chapterId && (
        <Card>
          <CardHeader title="Videos in this chapter" />
          {chapter.loading ? (
            <LoadingState rows={2} label="Loading videos" />
          ) : chapter.error || !chapter.data ? (
            <ErrorState message={chapter.error ?? "Could not load the chapter"} onRetry={chapter.reload} />
          ) : chapter.data.videos.length === 0 ? (
            <EmptyState title="No videos yet" description="Add the first lecture for this chapter above." />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {chapter.data.videos.map((v) => (
                <li key={v.id} className="overflow-hidden rounded-xl border border-gray-200 dark:border-white/[0.08]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full bg-gray-100 object-cover dark:bg-white/[0.06]"
                  />
                  <div className="flex items-start justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-800 dark:text-gray-100">{v.title}</p>
                      {v.durationSeconds ? (
                        <p className="text-sm text-gray-500 dark:text-gray-400">{formatDuration(v.durationSeconds)}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => setToRemove(v)}
                      aria-label={`Remove video ${v.title}`}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Modal
        open={!!toRemove}
        onClose={() => setToRemove(null)}
        title="Remove video?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setToRemove(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={removing} onClick={confirmRemove}>
              Remove
            </Button>
          </>
        }
      >
        <p className="text-gray-600 dark:text-gray-300">
          &quot;{toRemove?.title}&quot; will be removed from this chapter. You can only remove videos you added.
        </p>
      </Modal>
    </div>
  );
}
