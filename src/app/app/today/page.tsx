"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { ArticleList } from "@/components/article-list";
import { FilterBar, type Filters } from "@/components/filter-bar";

function TodayContent() {
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<Filters>({
    search: "",
    folder_id: searchParams.get("folder_id") ?? "",
    source_id: searchParams.get("source_id") ?? "",
    unread_only: false,
  });
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      folder_id: searchParams.get("folder_id") ?? "",
      source_id: searchParams.get("source_id") ?? "",
    }));
  }, [searchParams]);

  return (
    <>
      {showFilters && (
        <FilterBar
          filters={filters}
          onChange={(partial) => setFilters((prev) => ({ ...prev, ...partial }))}
        />
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
        <div>
          <h1 className="font-headline font-bold text-4xl text-[#e8e0f0] tracking-tight mb-2">
            Últimas Transmissões
          </h1>
          <p className="font-body text-[#a098b0] max-w-2xl">
            Tudo que importa. Nada que distrai. Dados sincronizados em tempo real das suas fontes favoritas.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`flex items-center gap-2 bg-[#141422] px-4 py-2 rounded-lg border text-sm font-label uppercase tracking-wider transition-colors ${
              showFilters
                ? "border-[#00ffcc]/40 text-[#00ffcc] shadow-[0_0_8px_rgba(0,255,204,0.2)]"
                : "border-[#302840]/30 text-[#a098b0] hover:text-[#00ffcc]"
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            Filtrar
          </button>
          <div className="flex bg-[#141422] rounded-lg p-1 border border-[#302840]/30">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded transition-colors ${
                viewMode === "grid"
                  ? "bg-[#ff2d78]/20 text-[#ff2d78] shadow-[0_0_8px_rgba(255,45,120,0.3)]"
                  : "text-[#a098b0] hover:text-[#e8e0f0]"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded transition-colors ${
                viewMode === "list"
                  ? "bg-[#ff2d78]/20 text-[#ff2d78] shadow-[0_0_8px_rgba(255,45,120,0.3)]"
                  : "text-[#a098b0] hover:text-[#e8e0f0]"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></svg>
            </button>
          </div>
        </div>
      </div>

      <ArticleList
        query={{
          days: 7,
          folder_id: filters.folder_id || undefined,
          source_id: filters.source_id || undefined,
          unread_only: filters.unread_only || undefined,
          search: filters.search || undefined,
          limit: 20,
        }}
        viewMode={viewMode}
        emptyMessage="Nenhuma transmissão nas últimas 24h. Adicione fontes para começar."
      />
    </>
  );
}

export default function TodayPage() {
  return (
    <div>
      <Suspense fallback={<div className="h-12 rounded-md bg-[#141422] animate-pulse mb-4" />}>
        <TodayContent />
      </Suspense>
    </div>
  );
}
