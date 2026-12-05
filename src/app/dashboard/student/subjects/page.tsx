"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, PlayCircle, Search } from "lucide-react";
import {
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Pagination,
  ProgressBar,
  Select,
} from "@/components/ui";
import { subjectsApi } from "@/lib/api/endpoints";
import { useApi } from "@/lib/useApi";

export default function SubjectsPage() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("");
  const [page, setPage] = useState(1);

  const { data, error, loading, reload } = useApi(
    () => subjectsApi.list({ q: search, grade, page, limit: 24 }),
    [search, grade, page],
  );

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Subjects" description="Pick a subject to see its chapters, lectures and quizzes." />

      <form
        className="mb-6 grid gap-3 sm:grid-cols-[1fr_200px_auto]"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setSearch(query.trim());
        }}
      >
        <Input
          aria-label="Search subjects"
          placeholder="Search subjects"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          aria-label="Filter by class"
          value={grade}
          onChange={(e) => {
            setGrade(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All classes</option>
          <option value="9-10">Class 9-10</option>
          <option value="11-12">Class 11-12</option>
        </Select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800 dark:bg-primary-350 dark:text-gray-900"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </button>
      </form>

      {loading && !data ? (
        <LoadingState label="Loading subjects" rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No subjects found"
          description={search || grade ? "Try a different search or class." : "Subjects will appear here once they are published."}
          icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((s) => (
              <li key={s.id}>
                <Link href={`/dashboard/student/subjects/${s.id}`} className="block h-full">
                  <Card className="flex h-full flex-col transition hover:border-primary-300 hover:shadow-sm dark:hover:border-primary-350/40">
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700 dark:bg-white/[0.06] dark:text-primary-350">
                        <BookOpen className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Class {s.grade}</span>
                    </div>
                    <h2 className="font-semibold text-gray-800 dark:text-gray-100">{s.name}</h2>
                    <p className="mt-1 line-clamp-2 flex-1 text-sm text-gray-500 dark:text-gray-400">{s.description}</p>
                    <p className="mt-3 flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                      <span>{s.chapterCount} chapters</span>
                      <span className="flex items-center gap-1">
                        <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        {s.videoCount} lectures
                      </span>
                    </p>
                    <ProgressBar
                      className="mt-3"
                      value={s.percent}
                      label={`${s.completedChapters}/${s.chapterCount} done`}
                      showValue
                    />
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
