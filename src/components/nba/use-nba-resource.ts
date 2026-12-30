"use client";

import { useEffect, useState } from "react";
import type { ApiEnvelope } from "@/lib/nba/types";

type ResourceState<T> = { key: string; response?: ApiEnvelope<T>; error?: string; loading: boolean };

export function useNbaResource<T>(resource: string | null, params: Record<string, string> = {}, refreshMs = 0, endpoint = "/api/nba") {
  const query = new URLSearchParams({ ...(resource ? { resource } : {}), ...params });
  const key = resource ? `${endpoint}?${query}` : "";
  const [state, setState] = useState<ResourceState<T>>({ key: "", loading: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    let busy = false;
    let retryAt = 0;
    async function load() {
      if (busy || Date.now() < retryAt) return;
      busy = true;
      try {
        const response = await fetch(key, { signal: controller.signal, cache: "no-store" });
        if (response.status === 429) {
          const seconds = Number(response.headers.get("retry-after")) || 60;
          retryAt = Date.now() + seconds * 1000;
        }
        if (!response.ok) {
          const body = await response.json().catch(() => ({})) as { error?: string };
          throw new Error(body.error ?? "The NBA feed is unavailable.");
        }
        const data = await response.json() as ApiEnvelope<T>;
        if (!controller.signal.aborted) setState({ key, response: data, loading: false });
      } catch (error) {
        if (!controller.signal.aborted) setState((previous) => ({
          key, response: previous.key === key && previous.response ? { ...previous.response, stale: true } : undefined,
          error: error instanceof Error ? error.message : "The NBA feed is unavailable.", loading: false,
        }));
      } finally {
        busy = false;
      }
    }
    void load();
    const timer = refreshMs ? window.setInterval(() => { if (!document.hidden) void load(); }, refreshMs) : undefined;
    return () => { controller.abort(); if (timer) window.clearInterval(timer); };
  }, [key, attempt, refreshMs]);

  const current = state.key === key ? state : { key, loading: Boolean(key) };
  return { ...current, retry: () => setAttempt((value) => value + 1) };
}
