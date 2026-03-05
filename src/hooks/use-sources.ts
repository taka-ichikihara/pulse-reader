"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SourceWithFolders } from "@/types";
import { basePath } from "@/lib/utils";

export const sourceKeys = {
  all: ["sources"] as const,
  list: () => ["sources", "list"] as const,
};

async function fetchSources(): Promise<SourceWithFolders[]> {
  const res = await fetch(`${basePath}/api/sources`);
  if (!res.ok) throw new Error("Failed to fetch sources");
  const { data } = await res.json();
  return data;
}

export function useSources() {
  return useQuery({
    queryKey: sourceKeys.list(),
    queryFn: fetchSources,
    staleTime: 30_000,
  });
}

export function useAddSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { feed_url: string; folder_id?: string }) => {
      const res = await fetch(`${basePath}/api/sources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to add source");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sourceKeys.all });
    },
  });
}

export function useRefreshSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${basePath}/api/sources/${id}/refresh`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to refresh source");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sourceKeys.all });
    },
  });
}

export function useDeleteSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await fetch(`${basePath}/api/sources`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error("Failed to delete source");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sourceKeys.all });
    },
  });
}
