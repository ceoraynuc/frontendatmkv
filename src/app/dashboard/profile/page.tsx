"use client";

import { Calendar, Flame, GraduationCap, Mail, MapPin, Pencil, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/app/components/Avatar";
import { subjectsApi, userApi } from "@/lib/api/endpoints";
import { useApi } from "@/lib/useApi";
import { formatDate } from "@/lib/format";
import { Badge, ButtonLink, Card, CardHeader, ErrorState, LoadingState, PageHeader } from "@/components/ui";

function Row({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <span className="mt-0.5 text-primary-700 dark:text-primary-350">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
        <dd className="break-words text-sm text-gray-800 dark:text-gray-100">{value || "—"}</dd>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { data: profile, error, loading, reload } = useApi(() => userApi.me(), []);
  const isStudent = profile?.role === "student";
  const subjects = useApi(
    () =>
      isStudent && profile && profile.enrolledSubjects.length
        ? subjectsApi.list({ limit: 100 })
        : Promise.resolve({ success: true as const, data: null }),
    [isStudent, profile?.enrolledSubjects.join(",")],
  );

  if (loading && !profile) return <LoadingState label="Loading your profile" />;
  if (error || !profile) return <ErrorState message={error ?? "Could not load your profile"} onRetry={reload} />;

  const enrolled = subjects.data?.items.filter((s) => profile.enrolledSubjects.includes(s.id)) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My profile"
        action={
          <ButtonLink href="/dashboard/profile/edit" icon={<Pencil className="h-4 w-4" aria-hidden="true" />}>
            Edit profile
          </ButtonLink>
        }
      />

      <Card className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
        <Avatar name={profile.name} src={profile.avatarUrl} size="lg" />
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">{profile.name}</h2>
          <p className="text-gray-500 dark:text-gray-400">{profile.email}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Badge className="capitalize">{profile.role}</Badge>
            {profile.grade && <Badge tone="gray">Class {profile.grade}</Badge>}
            {isStudent && (
              <Badge tone="gray">
                <Flame className="h-3 w-3" aria-hidden="true" />
                {profile.streak.current} day streak
              </Badge>
            )}
          </div>
          {profile.bio && <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">{profile.bio}</p>}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Details" />
          <dl className="divide-y divide-gray-100 dark:divide-white/[0.06]">
            <Row icon={<Mail className="h-4 w-4" aria-hidden="true" />} label="Email" value={profile.email} />
            <Row icon={<Phone className="h-4 w-4" aria-hidden="true" />} label="Phone" value={profile.phone} />
            <Row icon={<MapPin className="h-4 w-4" aria-hidden="true" />} label="City" value={profile.city} />
            {isStudent && (
              <Row
                icon={<GraduationCap className="h-4 w-4" aria-hidden="true" />}
                label="Class"
                value={profile.grade ? `Class ${profile.grade}` : null}
              />
            )}
            <Row
              icon={<Calendar className="h-4 w-4" aria-hidden="true" />}
              label="Joined"
              value={formatDate(profile.joinedAt)}
            />
          </dl>
        </Card>

        {isStudent && (
          <Card>
            <CardHeader title="My subjects" description="Subjects you study. Change them on the edit page." />
            {subjects.loading && profile.enrolledSubjects.length > 0 && <LoadingState rows={1} />}
            {subjects.error && <ErrorState message={subjects.error} onRetry={subjects.reload} />}
            {profile.enrolledSubjects.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                You have not picked subjects yet, so you see all subjects.
              </p>
            )}
            {enrolled.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {enrolled.map((s) => (
                  <li key={s.id}>
                    <Badge>
                      {s.name} ({s.grade})
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
