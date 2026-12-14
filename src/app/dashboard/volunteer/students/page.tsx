"use client";

import Link from "next/link";
import { useState } from "react";
import { Flame, Search, Users } from "lucide-react";
import { Card, EmptyState, ErrorState, Input, LoadingState, PageHeader, Pagination } from "@/components/ui";
import { volunteerApi } from "@/lib/api/endpoints";
import { formatDuration, timeAgo } from "@/lib/format";
import { useApi } from "@/lib/useApi";

export default function VolunteerStudentsPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const list = useApi(() => volunteerApi.students({ page, limit: 20, q: query || undefined }), [page, query]);

  return (
    <div className="space-y-6">
      <PageHeader title="My students" description="Progress of the students assigned to you." />

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search.trim());
          setPage(1);
        }}
        className="flex max-w-md items-end gap-2"
      >
        <div className="flex-1">
          <Input label="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Student name" />
        </div>
        <button
          type="submit"
          aria-label="Search students"
          className="mb-px rounded-lg bg-primary-700 p-2.5 text-white hover:bg-primary-800 dark:bg-primary-350 dark:text-gray-900"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      {list.loading ? (
        <LoadingState rows={4} label="Loading students" />
      ) : list.error || !list.data ? (
        <ErrorState message={list.error ?? "Could not load students"} onRetry={list.reload} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title={query ? "No students match your search" : "No students assigned yet"}
          description={query ? "Try a different name." : "An admin assigns students to volunteers."}
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <Card className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-gray-200 text-gray-500 dark:border-white/[0.08] dark:text-gray-400">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Student</th>
                  <th scope="col" className="px-5 py-3 font-medium">Grade</th>
                  <th scope="col" className="px-5 py-3 font-medium">Streak</th>
                  <th scope="col" className="px-5 py-3 font-medium">Chapters done</th>
                  <th scope="col" className="px-5 py-3 font-medium">Time spent</th>
                  <th scope="col" className="px-5 py-3 font-medium">Quizzes</th>
                  <th scope="col" className="px-5 py-3 font-medium">Avg score</th>
                  <th scope="col" className="px-5 py-3 font-medium">Last active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                {list.data.items.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                    <td className="px-5 py-3">
                      <Link
                        href={`/dashboard/volunteer/students/${s.id}`}
                        className="font-medium text-gray-800 hover:text-primary-700 dark:text-gray-100 dark:hover:text-primary-350"
                      >
                        {s.name}
                      </Link>
                      <p className="text-gray-500 dark:text-gray-400">{s.email}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{s.grade ?? "—"}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="h-4 w-4 text-primary-700 dark:text-primary-350" aria-hidden="true" />
                        {s.streak}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{s.chaptersCompleted}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{formatDuration(s.totalSeconds)}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{s.quizzesTaken}</td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">{s.averageScore === null ? "—" : `${s.averageScore}%`}</td>
                    <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{s.lastActiveAt ? timeAgo(s.lastActiveAt) : "Never"}</td>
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
    </div>
  );
}
