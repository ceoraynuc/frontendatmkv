"use client";

import { useEffect, useRef } from "react";
import { progressApi } from "@/lib/api/endpoints";

const FLUSH_EVERY_MS = 60_000;
const IDLE_AFTER_MS = 5 * 60_000;

/**
 * Track study time on a page. Seconds are counted only while the tab is
 * visible and the student has interacted in the last 5 minutes. The total is
 * sent to the API every minute and when the page is hidden or closed.
 */
export function useStudyTimer(chapterId: string | undefined, enabled = true) {
  const pending = useRef(0);
  const lastActivity = useRef(0);

  useEffect(() => {
    if (!enabled || !chapterId) return;
    lastActivity.current = Date.now();

    const flush = () => {
      const seconds = pending.current;
      if (seconds <= 0) return;
      pending.current = 0;
      void progressApi.addTime(seconds, chapterId);
    };

    const onActivity = () => {
      lastActivity.current = Date.now();
    };

    const tick = setInterval(() => {
      const visible = document.visibilityState === "visible";
      const active = Date.now() - lastActivity.current < IDLE_AFTER_MS;
      if (visible && active) pending.current += 1;
    }, 1000);

    const flusher = setInterval(flush, FLUSH_EVERY_MS);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else onActivity();
    };

    const events = ["mousemove", "keydown", "scroll", "touchstart", "pointerdown"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);

    return () => {
      clearInterval(tick);
      clearInterval(flusher);
      events.forEach((e) => window.removeEventListener(e, onActivity));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [chapterId, enabled]);
}
