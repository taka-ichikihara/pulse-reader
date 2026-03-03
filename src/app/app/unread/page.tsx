"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { ArticleList } from "@/components/article-list";
import { FilterBar, type Filters } from "@/components/filter-bar";
import { useLanguage } from "@/contexts/language-context";

export default function UnreadPage() {
  const { t } = useLanguage();
  const [filters, setFilters] = useState<Filters>({
    search: "",
    folder_id: "",
    source_id: "",
    unread_only: true,
  });

  return (
    <div>
      <div className="flex items-center gap-2 mb-5">
        <BookOpen className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-semibold">{t("nav_unread")}</h1>
      </div>

      <FilterBar
        filters={filters}
        onChange={(p) => setFilters((prev) => ({ ...prev, ...p }))}
        hideUnreadToggle
      />

      <ArticleList
        query={{
          days: 0,
          unread_only: true,
          folder_id: filters.folder_id || undefined,
          source_id: filters.source_id || undefined,
          search: filters.search || undefined,
          limit: 20,
        }}
        emptyMessage={t("unread_empty")}
      />
    </div>
  );
}
