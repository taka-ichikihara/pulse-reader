"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { ArticleList } from "@/components/article-list";
import { FilterBar, type Filters } from "@/components/filter-bar";
import { useLanguage } from "@/contexts/language-context";

function TodayContent() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const [filters, setFilters] = useState<Filters>({
    search: "",
    folder_id: searchParams.get("folder_id") ?? "",
    source_id: searchParams.get("source_id") ?? "",
    unread_only: false,
  });

  // Sincroniza os filtros sempre que a URL mudar (navegação pelo sidebar)
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      folder_id: searchParams.get("folder_id") ?? "",
      source_id: searchParams.get("source_id") ?? "",
    }));
  }, [searchParams]);

  return (
    <>
      <FilterBar
        filters={filters}
        onChange={(partial) => setFilters((prev) => ({ ...prev, ...partial }))}
      />
      <ArticleList
        query={{
          days: 7,
          folder_id: filters.folder_id || undefined,
          source_id: filters.source_id || undefined,
          unread_only: filters.unread_only || undefined,
          search: filters.search || undefined,
          limit: 20,
        }}
        emptyMessage={t("today_empty")}
      />
    </>
  );
}

export default function TodayPage() {
  const { t } = useLanguage();
  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <CalendarDays className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-semibold">{t("nav_today")}</h1>
        <span className="text-sm text-muted-foreground">{t("today_subtitle")}</span>
      </div>
      <Suspense fallback={<div className="h-12 rounded-md bg-muted animate-pulse mb-4" />}>
        <TodayContent />
      </Suspense>
    </div>
  );
}
