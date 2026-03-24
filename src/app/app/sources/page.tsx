"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Link as LinkIcon,
  Loader2,
  Plus,
  RefreshCw,
  Rss,
  Trash2,
} from "lucide-react";
import { useSources, useAddSource, useRefreshSource, useDeleteSource } from "@/hooks/use-sources";
import { formatRelativeDate, cn } from "@/lib/utils";

export default function SourcesPage() {
  const { data: sources, isLoading } = useSources();
  const addSource = useAddSource();
  const refreshSource = useRefreshSource();
  const deleteSource = useDeleteSource();

  const [feedUrl, setFeedUrl] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    try {
      await addSource.mutateAsync({ feed_url: feedUrl.trim() });
      setFeedUrl("");
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Falha ao adicionar fonte");
    }
  }

  async function handleRefresh(id: string) {
    setRefreshingId(id);
    try {
      await refreshSource.mutateAsync(id);
    } finally {
      setRefreshingId(null);
    }
  }

  const filtered = sources?.filter((s) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.title ?? "").toLowerCase().includes(q) ||
      s.feed_url.toLowerCase().includes(q)
    );
  });

  const totalSources = sources?.length ?? 0;
  const activeSources = sources?.filter((s) => s.status === "ok").length ?? 0;
  const errorSources = sources?.filter((s) => s.status === "error").length ?? 0;

  return (
    <div className="space-y-8">
      {/* ── Page header ── */}
      <div>
        <h1
          className="text-2xl font-headline font-bold tracking-tight text-[#ff2d78]"
          style={{ textShadow: "0 0 8px rgba(255,45,120,0.5)" }}
        >
          Gerenciar Fontes
        </h1>
        <p className="text-sm text-[#a098b0] mt-1">
          Adicione e gerencie seus feeds RSS para receber transmissões.
        </p>
      </div>

      {/* ── Add new source section ── */}
      <section className="relative rounded-xl p-6 bg-[#141422] overflow-hidden"
        style={{
          border: "1px solid rgba(255, 45, 120, 0.3)",
          boxShadow: "inset 0 0 12px rgba(255, 45, 120, 0.05)",
        }}
      >
        {/* Scan-line texture */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            background:
              "linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.25) 50%), linear-gradient(90deg, rgba(255,0,0,0.06), rgba(0,255,0,0.02), rgba(0,0,255,0.06))",
            backgroundSize: "100% 2px, 3px 100%",
          }}
        />
        <h3 className="font-headline text-lg mb-4 text-[#e8e0f0] relative z-10">
          Adicionar nova fonte RSS
        </h3>
        <form onSubmit={handleAdd} className="relative z-10 flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <span className="absolute inset-y-0 left-4 flex items-center text-[#00ffcc]">
              <LinkIcon className="w-4 h-4" />
            </span>
            <input
              type="url"
              required
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              placeholder="https://exemplo.com/feed.xml"
              className="w-full bg-[#0a0a12] border-b-2 border-[#302840] focus:border-[#00ffcc] py-3 pl-12 pr-4 text-[#e8e0f0] placeholder:text-[#5a5068] focus:outline-none focus:bg-[#1e1e30] transition-all font-label"
            />
          </div>
          <button
            type="submit"
            disabled={addSource.isPending}
            className="flex items-center justify-center gap-2 px-8 py-3 rounded-lg font-headline font-bold text-[#ff2d78] bg-[#ff2d78]/10 border border-[#ff2d78] hover:shadow-[0_0_16px_rgba(255,45,120,0.5)] active:scale-95 transition-all disabled:opacity-50"
          >
            {addSource.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Adicionar Feed
          </button>
        </form>
        {addError && (
          <p className="mt-3 text-sm text-[#ff4444] font-label relative z-10">{addError}</p>
        )}
      </section>

      {/* ── Search ── */}
      {(sources?.length ?? 0) > 0 && (
        <div className="relative">
          <Rss className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5a5068]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            placeholder="Buscar fontes..."
            className="w-full md:w-80 bg-[#141422] border border-[#302840] rounded-lg py-2 pl-10 pr-4 text-sm text-[#e8e0f0] placeholder:text-[#5a5068] focus:outline-none focus:border-[#00ffcc] focus:ring-1 focus:ring-[#00ffcc] transition-all"
          />
        </div>
      )}

      {/* ── Sources grid ── */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-[#ff2d78]" />
        </div>
      ) : !filtered?.length ? (
        <div className="text-center py-12 text-[#5a5068] text-sm font-label">
          {searchQuery ? "Nenhuma fonte encontrada." : "Nenhuma fonte cadastrada. Adicione seu primeiro feed RSS acima."}
        </div>
      ) : (() => {
        const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
        const page = Math.min(currentPage, totalPages);
        const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

        return (
          <>
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {paginated.map((source) => {
                const isError = source.status === "error";
                const isRefreshing = refreshingId === source.id;

                return (
                  <div
                    key={source.id}
                    className={cn(
                      "bg-[#111118] p-5 rounded-xl border transition-colors group",
                      isError
                        ? "border-[#ff4444]/20 hover:border-[#ff4444]/50"
                        : "border-[#302840] hover:border-[#ff2d78]/50"
                    )}
                  >
                    {/* Top row: icon + name + status */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div
                          className={cn(
                            "w-12 h-12 rounded-lg flex items-center justify-center border",
                            isError
                              ? "bg-[#ff4444]/5 border-[#ff4444]/20"
                              : "bg-[#28283e] border-[#302840]"
                          )}
                        >
                          {isError ? (
                            <AlertTriangle className="w-5 h-5 text-[#ff4444]" />
                          ) : (
                            <Rss className="w-5 h-5 text-[#00ffcc]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-headline font-bold text-[#e8e0f0] truncate">
                            {source.title ?? "Sem título"}
                          </h4>
                          <p className="text-xs text-[#5a5068] font-label truncate max-w-[280px]">
                            {source.feed_url}
                          </p>
                        </div>
                      </div>

                      {/* Status badge */}
                      {source.status === "ok" && (
                        <span className="flex items-center gap-1.5 bg-[#00ffcc]/10 text-[#00ffcc] text-[10px] px-2.5 py-1 rounded font-bold border border-[#00ffcc]/20 font-label uppercase tracking-wider flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#00ffcc] animate-pulse" />
                          Ativo
                        </span>
                      )}
                      {source.status === "error" && (
                        <span className="flex items-center gap-1.5 bg-[#ff4444]/10 text-[#ff4444] text-[10px] px-2.5 py-1 rounded font-bold border border-[#ff4444]/20 font-label uppercase tracking-wider flex-shrink-0">
                          Erro ao buscar
                        </span>
                      )}
                      {source.status === "pending" && (
                        <span className="flex items-center gap-1.5 bg-[#ffe04a]/10 text-[#ffe04a] text-[10px] px-2.5 py-1 rounded font-bold border border-[#ffe04a]/20 font-label uppercase tracking-wider flex-shrink-0">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Pendente
                        </span>
                      )}
                    </div>

                    {/* Bottom row: last update + actions */}
                    <div className="flex items-center justify-between pt-4 border-t border-[#302840]/50">
                      <div className="text-[10px] uppercase tracking-wider font-label">
                        {isError && source.last_error ? (
                          <span className="text-[#ff4444]">
                            {source.last_error.length > 40
                              ? source.last_error.slice(0, 40) + "…"
                              : source.last_error}
                          </span>
                        ) : source.last_fetched_at ? (
                          <span className="text-[#5a5068]">
                            Última atualização: {formatRelativeDate(source.last_fetched_at)}
                          </span>
                        ) : (
                          <span className="text-[#5a5068]">Aguardando primeira busca</span>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleRefresh(source.id)}
                          disabled={isRefreshing}
                          className="p-2 text-[#5a5068] hover:text-[#00ffcc] hover:bg-[#00ffcc]/10 rounded transition-all disabled:opacity-50"
                          title="Atualizar agora"
                        >
                          <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
                        </button>
                        <button
                          onClick={() => deleteSource.mutate([source.id])}
                          className="p-2 text-[#5a5068] hover:text-[#ff4444] hover:bg-[#ff4444]/10 rounded transition-all"
                          title="Excluir fonte"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between text-sm text-[#5a5068] font-label">
                <span>
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} de{" "}
                  {filtered.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 rounded border border-[#302840] text-[#5a5068] hover:border-[#ff2d78] hover:text-[#ff2d78] disabled:opacity-30 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-3 text-[#a098b0]">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="p-1.5 rounded border border-[#302840] text-[#5a5068] hover:border-[#ff2d78] hover:text-[#ff2d78] disabled:opacity-30 transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* ── Stats section ── */}
      {(sources?.length ?? 0) > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
          <div className="bg-[#141422] p-6 border-l-4 border-[#00ffcc] rounded-r-xl">
            <p className="text-xs text-[#5a5068] uppercase font-label mb-1 tracking-wider">
              Total de Fontes
            </p>
            <h5
              className="text-3xl font-headline font-black text-[#00ffcc]"
              style={{ textShadow: "0 0 8px currentColor" }}
            >
              {totalSources}
            </h5>
          </div>
          <div className="bg-[#141422] p-6 border-l-4 border-[#ff2d78] rounded-r-xl">
            <p className="text-xs text-[#5a5068] uppercase font-label mb-1 tracking-wider">
              Fontes Ativas
            </p>
            <h5
              className="text-3xl font-headline font-black text-[#ff2d78]"
              style={{ textShadow: "0 0 8px currentColor" }}
            >
              {activeSources}
            </h5>
          </div>
          <div className="bg-[#141422] p-6 border-l-4 border-[#ffe04a] rounded-r-xl">
            <p className="text-xs text-[#5a5068] uppercase font-label mb-1 tracking-wider">
              Com Erro
            </p>
            <h5
              className="text-3xl font-headline font-black text-[#ffe04a]"
              style={{ textShadow: "0 0 8px currentColor" }}
            >
              {errorSources}
            </h5>
          </div>
        </section>
      )}
    </div>
  );
}
