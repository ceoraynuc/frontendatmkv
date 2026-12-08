"use client";

import { useState } from "react";
import { History, Search } from "lucide-react";
import { Button, Card, EmptyState, ErrorState, Input, LoadingState, PageHeader, Pagination } from "@/components/ui";
import { adminApi } from "@/lib/api/endpoints";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

export default function AdminAuditLogPage() {
  const [filter, setFilter] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const list = useApi(() => adminApi.auditLogs({ page, limit: 50, action: action || undefined }), [page, action]);

  return (
    <div className="space-y-6">
      <PageHeader title="Audit log" description="Every admin action and sensitive change, newest first." />

      <form
        role="search"
        className="flex max-w-md items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setAction(filter.trim());
          setPage(1);
        }}
      >
        <div className="flex-1">
          <Input label="Action starts with" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="e.g. user. or content.approve" />
        </div>
        <Button type="submit" variant="secondary" icon={<Search className="h-4 w-4" aria-hidden="true" />}>
          Filter
        </Button>
      </form>

      {list.loading ? (
        <LoadingState rows={5} label="Loading audit log" />
      ) : list.error || !list.data ? (
        <ErrorState message={list.error ?? "Could not load the audit log"} onRetry={list.reload} />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No entries" icon={<History className="h-6 w-6" aria-hidden="true" />} />
      ) : (
        <Card className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-gray-200 text-gray-500 dark:border-white/[0.08] dark:text-gray-400">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Time</th>
                  <th scope="col" className="px-5 py-3 font-medium">Actor</th>
                  <th scope="col" className="px-5 py-3 font-medium">Action</th>
                  <th scope="col" className="px-5 py-3 font-medium">Target</th>
                  <th scope="col" className="px-5 py-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 align-top dark:divide-white/[0.08]">
                {list.data.items.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap px-5 py-3 text-gray-500 dark:text-gray-400">{formatDate(l.createdAt, true)}</td>
                    <td className="px-5 py-3">
                      <p className="text-gray-800 dark:text-gray-100">{l.actor?.name ?? "System"}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {l.actor?.email ?? ""} {l.actorRole ? `(${l.actorRole})` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <code className="rounded bg-primary-50 px-1.5 py-0.5 text-xs text-primary-800 dark:bg-white/[0.06] dark:text-primary-350">
                        {l.action}
                      </code>
                    </td>
                    <td className="px-5 py-3 text-gray-700 dark:text-gray-300">
                      {l.targetType ?? "—"}
                      {l.targetId && <span className="block break-all text-xs text-gray-500 dark:text-gray-400">{l.targetId}</span>}
                    </td>
                    <td className="px-5 py-3">
                      {l.details ? (
                        <details>
                          <summary className="cursor-pointer text-primary-700 dark:text-primary-350">View</summary>
                          <pre className="mt-2 max-w-md overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-gray-50 p-2 text-xs text-gray-700 dark:bg-white/[0.04] dark:text-gray-300">
                            {JSON.stringify(l.details, null, 2)}
                          </pre>
                        </details>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                      {l.ip && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">IP {l.ip}</p>}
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
    </div>
  );
}
