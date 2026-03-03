"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import { ArticleList } from "@/components/article-list";
import { FilterBar, type Filters } from "@/components/filter-bar";
import { useLanguage } from "@/contexts/language-context";

export default function SavedPage() {
  const { t } = useLanguage();
  const [filters, setFilters] = useState<Filters>({
    search: "",
    folder_id: "",
    source_id: "",
    unread_only: false,
  });

  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <Bookmark className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-semibold">{t("nav_saved")}</h1>
      </div>

      <FilterBar
        filters={filters}
        onChange={(p) => setFilters((prev) => ({ ...prev, ...p }))}
      />

      <ArticleList
        query={{
          days: 0,
          saved_only: true,
          folder_id: filters.folder_id || undefined,
          source_id: filters.source_id || undefined,
          search: filters.search || undefined,
          unread_only: filters.unread_only || undefined,
          limit: 20,
        }}
        emptyMessage={t("saved_empty")}
      />
    </div>
  );
}
