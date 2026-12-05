"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { notificationsApi } from "@/lib/api/endpoints";
import type { AppNotification } from "@/lib/api/types";
import { timeAgo } from "@/lib/format";
import { Spinner } from "@/components/ui";

const POLL_MS = 60_000;

export function NotificationBell() {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await notificationsApi.list({ limit: 5 });
    if (res.success) {
      setItems(res.data.items);
      setUnread(res.data.unread);
      setError(null);
    } else {
      setError(res.error);
    }
  }, []);

  // Initial load + poll while the tab is visible.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (timer) return;
      timer = setInterval(() => void load(), POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void load();
        start();
      } else {
        stop();
      }
    };
    // First load on the next tick (not synchronously inside the effect).
    const first = setTimeout(() => void load(), 0);
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(first);
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function openItem(n: AppNotification) {
    if (!n.read) {
      setItems((list) => list?.map((x) => (x.id === n.id ? { ...x, read: true } : x)) ?? null);
      setUnread((u) => Math.max(0, u - 1));
      void notificationsApi.read(n.id);
    }
    setOpen(false);
    if (n.link) router.push(n.link);
  }

  async function markAll() {
    setItems((list) => list?.map((x) => ({ ...x, read: true })) ?? null);
    setUnread(0);
    await notificationsApi.readAll();
  }

  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void load();
        }}
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="true"
        className="relative rounded-lg p-1 text-gray-600 transition hover:text-primary-700 dark:text-gray-300 dark:hover:text-primary-350"
      >
        <Bell size={20} aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-700 px-1 text-[10px] font-bold text-white dark:bg-primary-350 dark:text-gray-900">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] origin-top-right animate-scale-in rounded-xl border border-gray-200 bg-white shadow-lg dark:border-white/[0.08] dark:bg-[#161b22]">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-white/[0.08]">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline dark:text-primary-350"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items === null && !error && (
              <div className="flex justify-center p-6">
                <Spinner label="Loading notifications" />
              </div>
            )}
            {error && items === null && (
              <p className="p-4 text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}
            {items && items.length === 0 && (
              <p className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">You are all caught up.</p>
            )}
            {items && items.length > 0 && (
              <ul>
                {items.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openItem(n)}
                      className="flex w-full gap-3 px-4 py-3 text-left hover:bg-primary-50 dark:hover:bg-white/[0.04]"
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-primary-700 dark:bg-primary-350"}`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className={`block truncate text-sm ${n.read ? "text-gray-600 dark:text-gray-400" : "font-semibold text-gray-800 dark:text-gray-100"}`}>
                          {n.title}
                          {!n.read && <span className="sr-only"> (unread)</span>}
                        </span>
                        {n.body && <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{n.body}</span>}
                        <span className="block text-xs text-gray-400">{timeAgo(n.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link
            href="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-gray-200 px-4 py-3 text-center text-sm font-medium text-primary-700 hover:bg-primary-50 dark:border-white/[0.08] dark:text-primary-350 dark:hover:bg-white/[0.04]"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
