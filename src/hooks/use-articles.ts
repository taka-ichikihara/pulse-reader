"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { ArticleWithState, ArticlesQuery } from "@/types";
import { buildQueryString, basePath } from "@/lib/utils";

// ── Keys ────────────────────────────────────────────────────────────────────

export const articleKeys = {
  all: ["articles"] as const,
  list: (filters: ArticlesQuery) => ["articles", "list", filters] as const,
};

// ── Fetch helper ─────────────────────────────────────────────────────────────

async function fetchArticles(
  filters: ArticlesQuery & { cursor?: string }
): Promise<{ articles: ArticleWithState[]; next_cursor: string | null; total: number }> {
  const qs = buildQueryString({
    limit: filters.limit ?? 20,
    cursor: filters.cursor,
    folder_id: filters.folder_id,
    source_id: filters.source_id,
    unread_only: filters.unread_only,
    saved_only: filters.saved_only,
    search: filters.search,
    days: filters.days,
  });

  const res = await fetch(`${basePath}/api/articles${qs}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? "Failed to fetch articles");
  }
  const { data } = await res.json();
  return data;
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useArticles(filters: ArticlesQuery) {
  return useInfiniteQuery({
    queryKey: articleKeys.list(filters),
    queryFn: ({ pageParam }) =>
      fetchArticles({ ...filters, cursor: pageParam as string | undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
    staleTime: 60_000, // 1 minute
  });
}

export function useMarkRead() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      is_read,
    }: {
      id: string;
      is_read: boolean;
    }) => {
      const res = await fetch(`${basePath}/api/articles/${id}/state`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_read }),
      });
      if (!res.ok) throw new Error("Failed to update read state");
      return res.json();
    },
    onMutate: async ({ id, is_read }) => {
      await qc.cancelQueries({ queryKey: articleKeys.all });
      // Optimistic update across all article list queries
      qc.setQueriesData<ReturnType<typeof useArticles>["data"]>(
        { queryKey: articleKeys.all },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              articles: page.articles.map((a: ArticleWithState) =>
                a.id === id ? { ...a, is_read } : a
              ),
            })),
          };
        }
      );
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}

export function useToggleSaved() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      is_saved,
    }: {
      id: string;
      is_saved: boolean;
    }) => {
      const res = await fetch(`${basePath}/api/articles/${id}/state`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_saved }),
      });
      if (!res.ok) throw new Error("Failed to update saved state");
      return res.json();
    },
    onMutate: async ({ id, is_saved }) => {
      await qc.cancelQueries({ queryKey: articleKeys.all });
      qc.setQueriesData<ReturnType<typeof useArticles>["data"]>(
        { queryKey: articleKeys.all },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              articles: page.articles.map((a: ArticleWithState) =>
                a.id === id ? { ...a, is_saved } : a
              ),
            })),
          };
        }
      );
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}
