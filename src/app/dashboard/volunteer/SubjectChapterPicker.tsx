"use client";

import { Select } from "@/components/ui";
import { subjectsApi } from "@/lib/api/endpoints";
import { useApi } from "@/lib/useApi";

/**
 * Subject select followed by a chapter select (chapters load when a subject
 * is chosen). Used by uploads, videos and the quiz builder.
 */
export function SubjectChapterPicker({
  subjectId,
  chapterId,
  onSubjectChange,
  onChapterChange,
  chapterRequired = false,
  chapterLabel = "Chapter (optional)",
  subjectError,
  chapterError,
}: {
  subjectId: string;
  chapterId: string;
  onSubjectChange: (id: string) => void;
  onChapterChange: (id: string) => void;
  chapterRequired?: boolean;
  chapterLabel?: string;
  subjectError?: string | null;
  chapterError?: string | null;
}) {
  const subjects = useApi(() => subjectsApi.list({ limit: 100 }), []);
  const subject = useApi(
    () =>
      subjectId
        ? subjectsApi.get(subjectId)
        : Promise.resolve({ success: true as const, data: null }),
    [subjectId],
  );

  const chapters = subject.data?.chapters ?? [];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Select
        label="Subject"
        value={subjectId}
        onChange={(e) => {
          onSubjectChange(e.target.value);
          onChapterChange("");
        }}
        error={subjectError ?? subjects.error}
        disabled={subjects.loading}
      >
        <option value="">{subjects.loading ? "Loading subjects..." : "Choose a subject"}</option>
        {(subjects.data?.items ?? []).map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.grade})
          </option>
        ))}
      </Select>
      <Select
        label={chapterLabel}
        value={chapterId}
        onChange={(e) => onChapterChange(e.target.value)}
        disabled={!subjectId || subject.loading}
        error={chapterError ?? subject.error}
      >
        <option value="">
          {!subjectId ? "Choose a subject first" : subject.loading ? "Loading chapters..." : chapterRequired ? "Choose a chapter" : "No specific chapter"}
        </option>
        {chapters.map((c) => (
          <option key={c.id} value={c.id}>
            {c.order}. {c.title}
          </option>
        ))}
      </Select>
    </div>
  );
}
