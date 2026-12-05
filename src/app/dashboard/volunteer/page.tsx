"use client";

import Link from "next/link";
import { BookOpen, FileQuestion, FileUp, MessageCircleQuestion, PlayCircle, Users } from "lucide-react";
import { AnnouncementsCard } from "@/app/components/AnnouncementsCard";
import { Card, CardHeader, EmptyState, ErrorState, LoadingState, PageHeader, StatTile } from "@/components/ui";
import { volunteerApi } from "@/lib/api/endpoints";
import { timeAgo } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/useApi";

const quickLinks = [
  { href: "/dashboard/volunteer/uploads", label: "Upload notes or papers", icon: FileUp },
  { href: "/dashboard/volunteer/videos", label: "Embed a lecture video", icon: PlayCircle },
  { href: "/dashboard/volunteer/quizzes/new", label: "Create a quiz", icon: FileQuestion },
  { href: "/dashboard/volunteer/students", label: "View my students", icon: Users },
];

export default function VolunteerHomePage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi(() => volunteerApi.dashboard(), []);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome${user ? `, ${user.name.split(" ")[0]}` : ""}`}
        description="Here is what needs your attention today."
      />

      {loading ? (
        <LoadingState rows={2} label="Loading your dashboard" />
      ) : error || !data ? (
        <ErrorState message={error ?? "Could not load the dashboard"} onRetry={reload} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Pending uploads"
              value={data.uploads.pending}
              hint={`${data.uploads.approved} approved, ${data.uploads.rejected} rejected`}
              icon={<FileUp className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile
              label="Unanswered questions"
              value={data.unansweredQuestions}
              icon={<MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />}
            />
            <StatTile label="Assigned students" value={data.assignedStudents} icon={<Users className="h-5 w-5" aria-hidden="true" />} />
            <StatTile label="My quizzes" value={data.quizzes} icon={<BookOpen className="h-5 w-5" aria-hidden="true" />} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title="Open questions"
                description="Questions from your students waiting for an answer"
                icon={<MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />}
                action={
                  <Link href="/dashboard/volunteer/questions" className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-350">
                    View all
                  </Link>
                }
              />
              {data.recentQuestions.length === 0 ? (
                <EmptyState title="All caught up" description="There are no open questions right now." />
              ) : (
                <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                  {data.recentQuestions.map((q) => (
                    <li key={q.id}>
                      <Link
                        href={`/dashboard/volunteer/questions/${q.id}`}
                        className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-primary-50 dark:hover:bg-white/[0.04]"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-gray-800 dark:text-gray-100">{q.title}</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{q.studentName ?? "Student"}</span>
                        </span>
                        <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400">{timeAgo(q.updatedAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title="Quick links" />
              <ul className="space-y-1">
                {quickLinks.map(({ href, label, icon: Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 dark:text-gray-300 dark:hover:bg-white/[0.05] dark:hover:text-primary-350"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}

      <AnnouncementsCard />
    </div>
  );
}
