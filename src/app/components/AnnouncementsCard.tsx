"use client";

import { Megaphone } from "lucide-react";
import { announcementsApi } from "@/lib/api/endpoints";
import { useApi } from "@/lib/useApi";
import { formatDate } from "@/lib/format";
import { Badge, Card, CardHeader, ErrorState, Skeleton } from "@/components/ui";

/** Latest announcements for the signed-in user's role. Drop on any dashboard. */
export function AnnouncementsCard({ limit = 3 }: { limit?: number } = {}) {
  const { data, error, loading, reload } = useApi(() => announcementsApi.list({ limit }), [limit]);

  return (
    <Card>
      <CardHeader title="Announcements" icon={<Megaphone className="h-5 w-5" aria-hidden="true" />} />
      {loading && !data && (
        <div className="space-y-3" aria-hidden="true">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.items.length === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400">No announcements right now.</p>
      )}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-gray-200 dark:divide-white/[0.08]">
          {data.items.map((a) => (
            <li key={a.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium text-gray-800 dark:text-gray-100">{a.title}</h3>
                {a.subjectName && <Badge tone="gray">{a.subjectName}</Badge>}
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-gray-600 dark:text-gray-300">{a.body}</p>
              <p className="mt-1 text-xs text-gray-400">{formatDate(a.publishAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
