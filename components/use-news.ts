"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { NewsFeed } from "@/lib/news";
import type { NewsState } from "./context";

const key = "kp-news-v1";
const EVERY = 5 * 60000;
function saved(): NewsFeed | undefined {
  try {
    const feed = JSON.parse(localStorage.getItem(key) ?? "null");
    return Array.isArray(feed?.items) && Array.isArray(feed.sources) && feed.fetched ? feed : undefined;
  } catch {
    return undefined;
  }
}
/** Loads headlines, refreshes them while the page is visible, and falls back to the last saved copy. */
export function useNews() {
  const [news, set] = useState<NewsState>({ status: "loading", refreshing: true });
  const last = useRef(0);
  const refreshNews = useCallback(async () => {
    last.current = Date.now();
    set((n) => ({ ...n, refreshing: true }));
    try {
      const response = await fetch("/api/news", { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw Error("News " + response.status);
      const feed: NewsFeed = await response.json();
      if (!feed.items.length) throw Error("No headlines");
      set({ feed, status: "live", refreshing: false });
      try {
        localStorage.setItem(key, JSON.stringify(feed));
      } catch {}
    } catch {
      set((n) => {
        const feed = n.feed ?? saved();
        return { feed, status: feed ? "saved" : "failed", refreshing: false };
      });
    }
  }, []);
  useEffect(() => {
    const first = requestAnimationFrame(refreshNews);
    const check = () => {
      if (!document.hidden && Date.now() - last.current > EVERY) refreshNews();
    };
    const timer = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [refreshNews]);
  return { news, refreshNews };
}
