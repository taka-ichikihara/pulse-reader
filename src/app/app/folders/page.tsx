"use client";

import { useState } from "react";
import { Folder, FolderPlus, Loader2, Pencil, Trash2, X, Check } from "lucide-react";
import { useFolders, useCreateFolder, useUpdateFolder, useDeleteFolder } from "@/hooks/use-folders";
import { useSources } from "@/hooks/use-sources";
import { useLanguage } from "@/contexts/language-context";

export default function FoldersPage() {
  const { data: folders, isLoading } = useFolders();
  const { data: sources } = useSources();
  const createFolder = useCreateFolder();
  const updateFolder = useUpdateFolder();
  const deleteFolder = useDeleteFolder();
  const { t, lang } = useLanguage();

  const [newFolderName, setNewFolderName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [managingId, setManagingId] = useState<string | null>(null);
  const [selectedSources, setSelectedSources] = useState<Set<string>>(new Set());

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await createFolder.mutateAsync(newFolderName.trim());
    setNewFolderName("");
  }

  function startEdit(id: string, name: string) {
    setEditingId(id);
    setEditName(name);
  }

  async function saveEdit(id: string) {
    if (!editName.trim()) return;
    await updateFolder.mutateAsync({ id, name: editName.trim() });
    setEditingId(null);
  }

  function startManage(folderId: string) {
    const folder = folders?.find((f) => f.id === folderId);
    const currentSourceIds = new Set((folder?.sources ?? []).map((s) => s.id));
    setSelectedSources(currentSourceIds);
    setManagingId(folderId);
  }

  async function saveSources(folderId: string) {
    await updateFolder.mutateAsync({ id: folderId, source_ids: Array.from(selectedSources) });
    setManagingId(null);
  }

  function toggleSource(id: string) {
    setSelectedSources((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function sourceCountLabel(count: number) {
    if (lang === "pt-BR") {
      return `${count} ${count === 1 ? t("folders_source_count_one") : t("folders_source_count_other")}`;
    }
    return `${count} ${count === 1 ? t("folders_source_count_one") : t("folders_source_count_other")}`;
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <Folder className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-semibold">{t("nav_folders")}</h1>
      </div>

      {/* Create folder */}
      <form onSubmit={handleCreate} className="mb-6 flex gap-2">
        <input
          type="text"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          placeholder={t("folders_placeholder")}
          className="flex-1 px-3 py-2 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          type="submit"
          disabled={createFolder.isPending || !newFolderName.trim()}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          <FolderPlus className="w-4 h-4" />
          {t("folders_create_btn")}
        </button>
      </form>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : !folders?.length ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          {t("folders_empty")}
        </div>
      ) : (
        <div className="space-y-2">
          {folders.map((folder) => (
            <div key={folder.id} className="border border-border rounded-lg bg-card overflow-hidden">
              {/* Folder header */}
              <div className="flex items-center gap-3 p-3">
                <Folder className="w-4 h-4 text-muted-foreground flex-shrink-0" />

                {editingId === folder.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveEdit(folder.id)}
                      className="flex-1 px-2 py-1 text-sm rounded border border-border bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <button onClick={() => saveEdit(folder.id)} className="p-1 text-green-600 hover:bg-muted rounded">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => setEditingId(null)} className="p-1 text-muted-foreground hover:bg-muted rounded">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{folder.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {sourceCountLabel(folder.sources?.length ?? 0)}
                    </p>
                  </div>
                )}

                {editingId !== folder.id && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => startManage(folder.id)}
                      className="px-2 py-1 text-xs rounded border border-border hover:bg-muted"
                    >
                      {t("folders_manage_sources")}
                    </button>
                    <button
                      onClick={() => startEdit(folder.id, folder.name)}
                      className="p-1.5 rounded hover:bg-muted text-muted-foreground"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteFolder.mutate(folder.id)}
                      className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Source manager */}
              {managingId === folder.id && (
                <div className="border-t border-border p-3 bg-muted/30">
                  <p className="text-xs font-semibold text-muted-foreground mb-2">
                    {t("folders_select_sources")}
                  </p>
                  <div className="space-y-1 max-h-52 overflow-y-auto mb-3">
                    {(sources ?? []).map((s) => (
                      <label
                        key={s.id}
                        className="flex items-center gap-2 text-sm cursor-pointer rounded p-1.5 hover:bg-muted"
                      >
                        <input
                          type="checkbox"
                          checked={selectedSources.has(s.id)}
                          onChange={() => toggleSource(s.id)}
                          className="rounded"
                        />
                        <span className="truncate">{s.title ?? s.feed_url}</span>
                      </label>
                    ))}
                    {!sources?.length && (
                      <p className="text-xs text-muted-foreground">{t("folders_no_sources")}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => saveSources(folder.id)}
                      disabled={updateFolder.isPending}
                      className="px-3 py-1.5 rounded bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50"
                    >
                      {updateFolder.isPending ? t("folders_saving") : t("folders_save")}
                    </button>
                    <button
                      onClick={() => setManagingId(null)}
                      className="px-3 py-1.5 rounded border border-border text-xs hover:bg-muted"
                    >
                      {t("folders_cancel")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
