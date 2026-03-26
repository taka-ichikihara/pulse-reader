"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Folder,
  FolderOpen,
  FolderPlus,
  Loader2,
  Palette,
  Pencil,
  Rss,
  Search,
  Trash2,
  X,
} from "lucide-react";

const FOLDER_COLORS = [
  { label: "Rosa", value: "#ff2d78" },
  { label: "Ciano", value: "#00ffcc" },
  { label: "Amarelo", value: "#ffe04a" },
  { label: "Roxo", value: "#a855f7" },
  { label: "Azul", value: "#3b82f6" },
  { label: "Laranja", value: "#f97316" },
  { label: "Verde", value: "#22c55e" },
  { label: "Branco", value: "#e8e0f0" },
];
import {
  useFolders,
  useCreateFolder,
  useUpdateFolder,
  useDeleteFolder,
} from "@/hooks/use-folders";
import { useSources } from "@/hooks/use-sources";
import { cn } from "@/lib/utils";

export default function FoldersPage() {
  const { data: folders, isLoading } = useFolders();
  const { data: sources } = useSources();
  const createFolder = useCreateFolder();
  const updateFolder = useUpdateFolder();
  const deleteFolder = useDeleteFolder();

  const [newFolderName, setNewFolderName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<string | null>(null);
  const [showColorPicker, setShowColorPicker] = useState<string | null>(null);
  const [managingId, setManagingId] = useState<string | null>(null);
  const [selectedSources, setSelectedSources] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await createFolder.mutateAsync(newFolderName.trim());
    setNewFolderName("");
  }

  function startEdit(id: string, name: string, color: string | null) {
    setEditingId(id);
    setEditName(name);
    setEditColor(color);
    setShowColorPicker(null);
  }

  async function saveEdit(id: string) {
    if (!editName.trim()) return;
    await updateFolder.mutateAsync({ id, name: editName.trim(), color: editColor });
    setEditingId(null);
    setShowColorPicker(null);
  }

  async function handleColorChange(id: string, color: string) {
    setShowColorPicker(null);
    await updateFolder.mutateAsync({ id, color });
  }

  function startManage(folderId: string) {
    const folder = folders?.find((f) => f.id === folderId);
    const currentSourceIds = new Set((folder?.sources ?? []).map((s) => s.id));
    setSelectedSources(currentSourceIds);
    setManagingId(folderId);
    setSearchQuery("");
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

  const managedFolder = folders?.find((f) => f.id === managingId);

  const filteredSources = (sources ?? []).filter((s) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.title ?? "").toLowerCase().includes(q) ||
      s.feed_url.toLowerCase().includes(q)
    );
  });

  // ── Managing sources view ──
  if (managingId && managedFolder) {
    return (
      <div className="space-y-8">
        {/* Back + breadcrumb */}
        <button
          onClick={() => setManagingId(null)}
          className="flex items-center gap-2 text-[#a098b0] hover:text-[#00ffcc] transition-colors text-sm font-label"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Pastas
        </button>

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <span
              className="font-label text-[#00ffcc] text-xs tracking-widest uppercase"
              style={{ textShadow: "0 0 8px currentColor" }}
            >
              GERENCIAMENTO DE FONTES
            </span>
            <h1 className="text-3xl md:text-4xl font-bold font-headline text-[#e8e0f0]">
              Gerenciar Fontes da Pasta
            </h1>
            <p className="text-[#a098b0] max-w-xl">
              Filtre seu feed para &apos;{managedFolder.name}&apos;. Selecione as fontes que você
              deseja que apareçam nesta pasta de trabalho.
            </p>
          </div>
          <div className="flex gap-3 flex-shrink-0">
            <button
              onClick={() => setManagingId(null)}
              className="px-6 py-2.5 rounded-lg border border-[#302840] text-[#a098b0] font-label text-sm hover:bg-white/5 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={() => saveSources(managingId)}
              disabled={updateFolder.isPending}
              className="px-8 py-2.5 rounded-lg bg-[#0f0f1a] border border-[#ff2d78]/50 text-[#ff2d78] font-bold font-headline text-sm hover:shadow-[0_0_24px_rgba(255,45,120,0.5)] transition-all disabled:opacity-50"
              style={{ boxShadow: "0 0 16px rgba(255, 45, 120, 0.3)" }}
            >
              {updateFolder.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
              ) : null}
              Salvar Alterações
            </button>
          </div>
        </div>

        {/* Bento grid layout */}
        <div className="grid grid-cols-12 gap-6">
          {/* ── Main selection area ── */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5a5068]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar fontes..."
                className="w-full bg-[#141422] border border-[#302840] rounded-lg py-2.5 pl-10 pr-4 text-sm text-[#e8e0f0] placeholder:text-[#5a5068] focus:outline-none focus:border-[#00ffcc]/50 transition-all"
              />
            </div>

            {/* Source grid */}
            {!sources?.length ? (
              <div className="text-center py-12 text-[#5a5068] text-sm font-label">
                Nenhuma fonte cadastrada. Adicione fontes primeiro na página de Fontes.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSources.map((source) => {
                  const isSelected = selectedSources.has(source.id);

                  return (
                    <label
                      key={source.id}
                      className={cn(
                        "group flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all",
                        "bg-[#141422] border",
                        isSelected
                          ? "border-[#ff2d78]/40 bg-[#ff2d78]/5"
                          : "border-[#302840] hover:border-[#ff2d78]/30 hover:bg-[#1e1e30]"
                      )}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div
                          className={cn(
                            "w-12 h-12 rounded-lg flex items-center justify-center border flex-shrink-0",
                            isSelected
                              ? "bg-[#ff2d78]/10 border-[#ff2d78]/30"
                              : "bg-[#0a0a12] border-[#302840] group-hover:border-[#ff2d78]/20"
                          )}
                        >
                          <Rss
                            className={cn(
                              "w-5 h-5",
                              isSelected ? "text-[#ff2d78]" : "text-[#5a5068]"
                            )}
                          />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-[#e8e0f0] text-sm truncate">
                            {source.title ?? "Sem título"}
                          </h4>
                          <p className="text-[10px] text-[#a098b0] font-label uppercase tracking-wider truncate">
                            {source.feed_url.replace(/^https?:\/\//, "").split("/")[0]}
                          </p>
                        </div>
                      </div>

                      {/* Custom checkbox */}
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSource(source.id)}
                        className="sr-only peer"
                      />
                      <div
                        className={cn(
                          "w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all flex-shrink-0",
                          isSelected
                            ? "bg-[#ff2d78] border-[#ff2d78]"
                            : "border-[#302840] group-hover:border-[#5a5068]"
                        )}
                        style={
                          isSelected
                            ? { boxShadow: "0 0 10px rgba(255, 45, 120, 0.6)" }
                            : undefined
                        }
                      >
                        {isSelected && <Check className="w-4 h-4 text-white" />}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Side info panel ── */}
          <div className="col-span-12 lg:col-span-4">
            <div
              className="p-6 rounded-2xl bg-[#141422] border border-[#ff2d78]/20 relative overflow-hidden"
              style={{
                boxShadow:
                  "inset 0 0 12px rgba(255, 45, 120, 0.1), 0 0 16px rgba(255, 45, 120, 0.1)",
              }}
            >
              {/* Decorative blur */}
              <div className="absolute -top-12 -right-12 w-32 h-32 bg-[#ff2d78]/10 rounded-full blur-2xl" />

              <h5 className="font-headline font-bold text-xl mb-4 flex items-center gap-2 relative z-10">
                <FolderOpen className="w-5 h-5 text-[#ff2d78]" />
                <span className="text-[#e8e0f0]">{managedFolder.name}</span>
              </h5>

              <ul className="space-y-4 mb-6 relative z-10">
                <li className="flex justify-between items-center text-sm">
                  <span className="text-[#a098b0]">Fontes Selecionadas</span>
                  <span
                    className="font-label font-bold text-[#00ffcc]"
                    style={{ textShadow: "0 0 6px currentColor" }}
                  >
                    {selectedSources.size}
                  </span>
                </li>
                <li className="flex justify-between items-center text-sm">
                  <span className="text-[#a098b0]">Total Disponível</span>
                  <span className="font-label font-bold text-[#e8e0f0]">
                    {sources?.length ?? 0}
                  </span>
                </li>
              </ul>

              <div className="p-3 bg-[#0a0a12] rounded-lg border border-[#302840] text-[11px] text-[#a098b0] leading-relaxed relative z-10">
                <span className="text-[#ffe04a]">DICA:</span> Use etiquetas para categorizar
                ainda mais as fontes nesta pasta para modos de leitura focados.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Folders list view ──
  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h1
          className="text-2xl font-headline font-bold tracking-tight text-[#ff2d78]"
          style={{ textShadow: "0 0 8px rgba(255,45,120,0.5)" }}
        >
          Pastas
        </h1>
        <p className="text-sm text-[#a098b0] mt-1">
          Organize suas fontes em pastas para leitura focada.
        </p>
      </div>

      {/* Create folder */}
      <section
        className="relative rounded-xl p-6 bg-[#141422] overflow-hidden"
        style={{
          border: "1px solid rgba(255, 45, 120, 0.3)",
          boxShadow: "inset 0 0 12px rgba(255, 45, 120, 0.05)",
        }}
      >
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            background:
              "linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.25) 50%), linear-gradient(90deg, rgba(255,0,0,0.06), rgba(0,255,0,0.02), rgba(0,0,255,0.06))",
            backgroundSize: "100% 2px, 3px 100%",
          }}
        />
        <h3 className="font-headline text-lg mb-4 text-[#e8e0f0] relative z-10">
          Criar nova pasta
        </h3>
        <form onSubmit={handleCreate} className="relative z-10 flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <span className="absolute inset-y-0 left-4 flex items-center text-[#00ffcc]">
              <Folder className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nome da pasta..."
              className="w-full bg-[#0a0a12] border-b-2 border-[#302840] focus:border-[#00ffcc] py-3 pl-12 pr-4 text-[#e8e0f0] placeholder:text-[#5a5068] focus:outline-none focus:bg-[#1e1e30] transition-all font-label"
            />
          </div>
          <button
            type="submit"
            disabled={createFolder.isPending || !newFolderName.trim()}
            className="flex items-center justify-center gap-2 px-8 py-3 rounded-lg font-headline font-bold text-[#ff2d78] bg-[#ff2d78]/10 border border-[#ff2d78] hover:shadow-[0_0_16px_rgba(255,45,120,0.5)] active:scale-95 transition-all disabled:opacity-50"
          >
            {createFolder.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FolderPlus className="w-4 h-4" />
            )}
            Criar Pasta
          </button>
        </form>
      </section>

      {/* Folders list */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-[#ff2d78]" />
        </div>
      ) : !folders?.length ? (
        <div className="text-center py-12 text-[#5a5068] text-sm font-label">
          Nenhuma pasta criada ainda. Crie sua primeira pasta acima.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {folders.map((folder) => {
            const sourceCount = folder.sources?.length ?? 0;

            return (
              <div
                key={folder.id}
                className="bg-[#111118] rounded-xl border border-[#302840] hover:border-[#ff2d78]/50 transition-all group overflow-hidden"
              >
                {/* Folder header */}
                <div className="p-5">
                  {editingId === folder.id ? (
                    <div className="mb-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          autoFocus
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && saveEdit(folder.id)}
                          className="flex-1 px-3 py-1.5 text-sm rounded-lg bg-[#0a0a12] border border-[#302840] text-[#e8e0f0] focus:outline-none focus:border-[#00ffcc] font-label"
                        />
                        <button
                          onClick={() => saveEdit(folder.id)}
                          className="p-1.5 text-[#00ffcc] hover:bg-[#00ffcc]/10 rounded transition-all"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setEditingId(null); setShowColorPicker(null); }}
                          className="p-1.5 text-[#5a5068] hover:bg-white/5 rounded transition-all"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      {/* Inline color picker while editing */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-label text-[#5a5068] uppercase tracking-wider">Cor:</span>
                        {FOLDER_COLORS.map((c) => (
                          <button
                            key={c.value}
                            title={c.label}
                            onClick={() => setEditColor(c.value)}
                            className="w-5 h-5 rounded-full border-2 transition-all"
                            style={{
                              backgroundColor: c.value,
                              borderColor: editColor === c.value ? "#fff" : "transparent",
                              boxShadow: editColor === c.value ? `0 0 6px ${c.value}` : "none",
                            }}
                          />
                        ))}
                        {editColor && (
                          <button
                            onClick={() => setEditColor(null)}
                            className="text-[10px] font-label text-[#5a5068] hover:text-[#ff4444] transition-colors"
                          >
                            limpar
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <FolderOpen
                          className="w-5 h-5 flex-shrink-0"
                          style={{ color: folder.color ?? "#ff2d78" }}
                        />
                        <h3 className="font-headline font-bold text-[#e8e0f0] truncate">
                          {folder.name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity relative">
                        {/* Color picker trigger */}
                        <div className="relative">
                          <button
                            onClick={() => setShowColorPicker(showColorPicker === folder.id ? null : folder.id)}
                            title="Mudar cor"
                            className="p-1.5 text-[#5a5068] hover:text-[#ffe04a] hover:bg-[#ffe04a]/10 rounded transition-all"
                          >
                            <Palette className="w-3.5 h-3.5" />
                          </button>
                          {showColorPicker === folder.id && (
                            <div
                              className="absolute right-0 top-8 z-20 p-3 rounded-xl bg-[#0a0a12] border border-[#302840] shadow-xl flex flex-wrap gap-2 w-36"
                              style={{ boxShadow: "0 0 20px rgba(0,0,0,0.6)" }}
                            >
                              {FOLDER_COLORS.map((c) => (
                                <button
                                  key={c.value}
                                  title={c.label}
                                  onClick={() => handleColorChange(folder.id, c.value)}
                                  className="w-6 h-6 rounded-full border-2 transition-all hover:scale-110"
                                  style={{
                                    backgroundColor: c.value,
                                    borderColor: folder.color === c.value ? "#fff" : "transparent",
                                    boxShadow: folder.color === c.value ? `0 0 6px ${c.value}` : "none",
                                  }}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => startEdit(folder.id, folder.name, folder.color)}
                          className="p-1.5 text-[#5a5068] hover:text-[#00ffcc] hover:bg-[#00ffcc]/10 rounded transition-all"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteFolder.mutate(folder.id)}
                          className="p-1.5 text-[#5a5068] hover:text-[#ff4444] hover:bg-[#ff4444]/10 rounded transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Source count */}
                  <div className="flex items-center justify-between text-sm mb-4">
                    <span className="text-[#a098b0]">Fontes ativas</span>
                    <span
                      className="font-label font-bold text-[#00ffcc]"
                      style={{ textShadow: "0 0 6px currentColor" }}
                    >
                      {sourceCount}
                    </span>
                  </div>

                  {/* Source previews */}
                  {sourceCount > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {folder.sources.slice(0, 4).map((s) => (
                        <span
                          key={s.id}
                          className="text-[10px] font-label px-2 py-0.5 rounded bg-[#1e1e30] text-[#a098b0] border border-[#302840] truncate max-w-[120px]"
                        >
                          {s.title ?? "Sem título"}
                        </span>
                      ))}
                      {sourceCount > 4 && (
                        <span className="text-[10px] font-label px-2 py-0.5 rounded bg-[#1e1e30] text-[#5a5068] border border-[#302840]">
                          +{sourceCount - 4}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Manage button */}
                <button
                  onClick={() => startManage(folder.id)}
                  className="w-full py-3 text-sm font-label uppercase tracking-wider text-[#ff2d78] border-t border-[#302840] hover:bg-[#ff2d78]/5 transition-all"
                >
                  Gerenciar Fontes
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
