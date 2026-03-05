"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { FolderWithSources } from "@/types";
import { basePath } from "@/lib/utils";

export const folderKeys = {
  all: ["folders"] as const,
  list: () => ["folders", "list"] as const,
};

async function fetchFolders(): Promise<FolderWithSources[]> {
  const res = await fetch(`${basePath}/api/folders`);
  if (!res.ok) throw new Error("Failed to fetch folders");
  const { data } = await res.json();
  return data;
}

export function useFolders() {
  return useQuery({
    queryKey: folderKeys.list(),
    queryFn: fetchFolders,
    staleTime: 60_000,
  });
}

export function useCreateFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch(`${basePath}/api/folders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to create folder");
      return json.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: folderKeys.all }),
  });
}

export function useUpdateFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      name,
      color,
      source_ids,
    }: {
      id: string;
      name?: string;
      color?: string | null;
      source_ids?: string[];
    }) => {
      const res = await fetch(`${basePath}/api/folders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color, source_ids }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to update folder");
      return json.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: folderKeys.all }),
  });
}

export function useDeleteFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${basePath}/api/folders/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete folder");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: folderKeys.all }),
  });
}
