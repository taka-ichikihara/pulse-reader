"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bell, Rss, X } from "lucide-react";
import { useSources } from "@/hooks/use-sources";
import { formatRelativeDate, cn } from "@/lib/utils";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data: sources } = useSources();

  // Sort by created_at desc, take last 8
  const recent = [...(sources ?? [])]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 8);

  const hasNew = recent.length > 0;

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-2 text-slate-400 hover:text-[#00ffcc] transition-all duration-300 relative"
      >
        <Bell className="w-5 h-5" />
        {hasNew && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#ff2d78] rounded-full animate-pulse" />
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-[#ff2d78]/20 bg-[#0a0a12] overflow-hidden z-[100]"
          style={{ boxShadow: "0 0 30px rgba(0,0,0,0.6), 0 0 15px rgba(255,45,120,0.1)" }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#302840]">
            <h3
              className="text-sm font-headline font-bold text-[#ff2d78]"
              style={{ textShadow: "0 0 6px currentColor" }}
            >
              Notificações
            </h3>
            <button
              onClick={() => setOpen(false)}
              className="p-1 text-[#5a5068] hover:text-[#ff2d78] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto">
            {recent.length === 0 ? (
              <div className="px-4 py-8 text-center text-[#5a5068] text-sm font-label">
                Nenhuma notificação
              </div>
            ) : (
              recent.map((source) => (
                <div
                  key={source.id}
                  className="flex items-start gap-3 px-4 py-3 border-b border-[#302840]/50 hover:bg-white/5 transition-colors"
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5",
                      source.status === "ok"
                        ? "bg-[#00ffcc]/10 border border-[#00ffcc]/20"
                        : source.status === "error"
                        ? "bg-[#ff4444]/10 border border-[#ff4444]/20"
                        : "bg-[#ffe04a]/10 border border-[#ffe04a]/20"
                    )}
                  >
                    <Rss
                      className={cn(
                        "w-3.5 h-3.5",
                        source.status === "ok"
                          ? "text-[#00ffcc]"
                          : source.status === "error"
                          ? "text-[#ff4444]"
                          : "text-[#ffe04a]"
                      )}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#e8e0f0] truncate">
                      {source.status === "ok"
                        ? `Fonte "${source.title ?? "Sem título"}" adicionada`
                        : source.status === "error"
                        ? `Erro na fonte "${source.title ?? "Sem título"}"`
                        : `Fonte "${source.title ?? "Sem título"}" pendente`}
                    </p>
                    <p className="text-[10px] text-[#5a5068] font-label truncate">
                      {source.feed_url}
                    </p>
                    <p className="text-[10px] text-[#a098b0] font-label mt-0.5">
                      {formatRelativeDate(source.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {recent.length > 0 && (
            <Link
              href="/app/sources"
              className="block px-4 py-2.5 text-center text-[10px] font-label uppercase tracking-widest text-[#00ffcc] hover:bg-[#00ffcc]/5 border-t border-[#302840] transition-colors"
            >
              Ver todas as fontes
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
