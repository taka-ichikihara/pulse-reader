"use client";

import { Search, X } from "lucide-react";
import { useFolders } from "@/hooks/use-folders";
import { useSources } from "@/hooks//use-sources";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";

export interface Filters {
  search: string;
  folder_id: string;
  source_id: string;
  unread_only: boolean;
}

interface FilterBarProps {
  filters: Filters;
  onChange: (f: Partial<Filters>) => void;
  hideUnreadToggle?: boolean;
}

export function FilterBar({ filters, onChange, hideUnreadToggle }: FilterBarProps) {
  const { data: folders } = useFolders();
  const { data: sources } = useSources();
  const { t } = useLanguage();

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      {/* Search */}
      <div className="relative flex-1 min-w-48">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a098b0]" />
        <input
          type="text"
          placeholder={t("filter_search")}
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
          className={cn(
            "w-full pl-8 pr-8 py-1.5 text-sm rounded-lg font-label",
            "bg-[#1e1e30] border border-[#302840]/30 text-[#e8e0f0] placeholder-[#a098b0]/50",
            "focus:outline-none focus:ring-1 focus:ring-[#ff2d78] focus:border-[#ff2d78]",
            "transition-all duration-300"
          )}
        />
        {filters.search && (
          <button
            onClick={() => onChange({ search: "" })}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[#a098b0] hover:text-[#ff2d78] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Folder filter */}
      <select
        value={filters.folder_id}
        onChange={(e) => onChange({ folder_id: e.target.value, source_id: "" })}
        className={cn(
          "text-sm rounded-lg font-label py-1.5 px-2",
          "bg-[#1e1e30] border border-[#302840]/30 text-[#e8e0f0]",
          "focus:outline-none focus:ring-1 focus:ring-[#ff2d78] focus:border-[#ff2d78]",
          "transition-all duration-300"
        )}
      >
        <option value="">{t("filter_all_folders")}</option>
        {(folders ?? []).map((f) => (
          <option key={f.id} value={f.id}>{f.name}</option>
        ))}
      </select>

      {/* Source filter */}
      <select
        value={filters.source_id}
        onChange={(e) => onChange({ source_id: e.target.value, folder_id: "" })}
        className={cn(
          "text-sm rounded-lg font-label py-1.5 px-2",
          "bg-[#1e1e30] border border-[#302840]/30 text-[#e8e0f0]",
          "focus:outline-none focus:ring-1 focus:ring-[#ff2d78] focus:border-[#ff2d78]",
          "transition-all duration-300"
        )}
      >
        <option value="">{t("filter_all_sources")}</option>
        {(sources ?? []).map((s) => (
          <option key={s.id} value={s.id}>{s.title ?? s.feed_url}</option>
        ))}
      </select>

      {/* Unread toggle */}
      {!hideUnreadToggle && (
        <button
          onClick={() => onChange({ unread_only: !filters.unread_only })}
          className={cn(
            "px-3 py-1.5 text-sm rounded-lg font-label border transition-all duration-300",
            filters.unread_only
              ? "border-[#ff2d78]/50 bg-[#ff2d78]/10 text-[#ff2d78] shadow-[0_0_8px_rgba(255,45,120,0.2)]"
              : "border-[#302840]/30 bg-[#1e1e30] text-[#a098b0] hover:text-[#e8e0f0] hover:border-[#302840]/60"
          )}
        >
          {t("filter_unread_only")}
        </button>
      )}
    </div>
  );
}
