"use client";

import { useCallback, useEffect, useState, type DependencyList } from "react";
import type { ApiResult } from "@/lib/api";

export interface ApiState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  /** Fetch again (e.g. after an error or a change). */
  reload: () => void;
  /** Update the cached data locally (optimistic updates). */
  setData: (updater: (prev: T | null) => T | null) => void;
}

/**
 * Load data from the API when the component mounts or `deps` change.
 * Handles loading and error state and ignores results of stale requests.
 */
export function useApi<T>(fetcher: () => Promise<ApiResult<T>>, deps: DependencyList = []): ApiState<T> {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetcher().then((res) => {
      if (cancelled) return;
      setState(
        res.success
          ? { data: res.data, error: null, loading: false }
          : { data: null, error: res.error, loading: false },
      );
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setNonce((n) => n + 1);
  }, []);

  const setData = useCallback((updater: (prev: T | null) => T | null) => {
    setState((s) => ({ ...s, data: updater(s.data) }));
  }, []);

  return { ...state, reload, setData };
}
