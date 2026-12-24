"use client";
import { SessionProvider, useSession } from "next-auth/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  clearSavedQueries,
  restoreQueries,
  saveQueries,
  savedQueryUser,
} from "@/lib/query-cache";
import { Toaster } from "sonner";
import { useLayoutEffect, useRef, useState } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            // Keep unused data for 30 minutes so going back to a page shows it at once.
            gcTime: 30 * 60 * 1000,
            retry: 1,
          },
        },
      })
  );

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <QueryCacheKeeper client={queryClient} />
        {children}
        <Toaster
          theme="dark"
          position="top-right"
          toastOptions={{
            style: {
              background: "#11161e",
              border: "1px solid #303947",
              color: "#e2e8f0",
            },
          }}
        />
      </QueryClientProvider>
    </SessionProvider>
  );
}

/** Restores the last data of this tab before the first paint and saves new data for the next reload. */
function QueryCacheKeeper({ client }: { client: QueryClient }) {
  const { data, status } = useSession();
  const restored = useRef(false);
  const u = data?.user as
    | { _id?: string; id?: string; email?: string | null }
    | undefined;
  const user = u?._id || u?.id || u?.email || "";

  // Runs before the page's queries start fetching, so cached rows replace the loaders.
  useLayoutEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (savedQueryUser()) restoreQueries(client);
  }, [client]);

  useLayoutEffect(() => {
    if (status === "unauthenticated") {
      clearSavedQueries();
      client.clear();
      return;
    }
    if (status !== "authenticated" || !user) return;
    const owner = savedQueryUser();
    if (owner && owner !== user) {
      // Another account signed in on this tab: drop the previous account's data.
      clearSavedQueries();
      client.clear();
    }
    return saveQueries(client, user);
  }, [client, status, user]);

  return null;
}
