"use client";
// Keeps the React Query cache across a page reload, so a reload shows the last data at once and
// refreshes it in the background instead of showing loaders while the API answers.
// The cache lives in sessionStorage (this tab only, gone when the tab closes) because it holds
// personal data; it is tied to the signed-in user and cleared when the user changes or signs out.
import {
  dehydrate,
  hydrate,
  type DehydratedState,
  type QueryClient,
} from "@tanstack/react-query";

const KEY = "kora-query-cache";
const MAX_AGE = 30 * 60 * 1000;
const MAX_CHARS = 3_000_000;

type Saved = { user: string; at: number; state: DehydratedState };

function read(): Saved | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

export function clearSavedQueries() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}

/** The user the saved cache belongs to, if there is a saved cache. */
export function savedQueryUser() {
  return read()?.user ?? null;
}

/** Puts the saved cache back into the client. With `user`, only a cache saved for that user is used. */
export function restoreQueries(client: QueryClient, user?: string) {
  const saved = read();
  if (!saved) return false;
  if ((user && saved.user !== user) || Date.now() - saved.at > MAX_AGE) {
    clearSavedQueries();
    return false;
  }
  try {
    hydrate(client, saved.state);
    // Show the saved rows at once, but always refetch: a reload must not hide newer changes.
    void client.invalidateQueries();
    return true;
  } catch {
    clearSavedQueries();
    return false;
  }
}

/** Saves successful queries whenever the cache changes (at most once a second). Returns the unsubscribe. */
export function saveQueries(client: QueryClient, user: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const write = () => {
    timer = undefined;
    try {
      const state = dehydrate(client, {
        shouldDehydrateQuery: (q) =>
          q.state.status === "success" && q.meta?.persist !== false,
      });
      const text = JSON.stringify({ user, at: Date.now(), state } satisfies Saved);
      if (text.length > MAX_CHARS) return;
      sessionStorage.setItem(KEY, text);
    } catch {
      /* quota or serialisation error: keep the in-memory cache only */
    }
  };
  const unsubscribe = client.getQueryCache().subscribe((event) => {
    if (event.type !== "updated" && event.type !== "removed") return;
    if (!timer) timer = setTimeout(write, 1000);
  });
  return () => {
    unsubscribe();
    if (timer) clearTimeout(timer);
  };
}
