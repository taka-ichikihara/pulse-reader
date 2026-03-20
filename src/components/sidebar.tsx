"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Folder,
  LayoutDashboard,
  LogOut,
  Moon,
  Rss,
  Settings,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn, basePath } from "@/lib/utils";
import { useFolders, useUpdateFolder } from "@/hooks/use-folders";
import { signOut } from "@/lib/auth-client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import type { Source } from "@/types";

interface SidebarProps {
  onClose?: () => void;
  isAdmin?: boolean;
}

const FOLDER_COLORS = [
  "#ef4444", "#f97316", "#f59e0b", "#84cc16",
  "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6",
  "#ec4899", "#64748b", "#e2e8f0",
];

function getFaviconUrl(source: Source): string {
  try {
    const base = source.site_url ?? source.feed_url;
    const { hostname } = new URL(base);
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
  } catch {
    return "";
  }
}

function ColorPicker({
  current,
  onSelect,
  onClose,
}: {
  current: string | null;
  onSelect: (color: string | null) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute left-6 top-6 z-50 p-2 rounded-xl bg-zinc-800 border border-white/10 shadow-xl"
    >
      <div className="grid grid-cols-4 gap-1.5 mb-2">
        {FOLDER_COLORS.map((color) => (
          <button
            key={color}
            onClick={() => { onSelect(color); onClose(); }}
            className={cn(
              "w-6 h-6 rounded-full border-2 transition-transform hover:scale-110",
              current === color ? "border-white" : "border-transparent"
            )}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      {current && (
        <button
          onClick={() => { onSelect(null); onClose(); }}
          className="w-full text-xs text-zinc-400 hover:text-white py-1 rounded hover:bg-white/10 transition-colors"
        >
          Remover cor
        </button>
      )}
    </div>
  );
}

export function Sidebar({ onClose, isAdmin }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: folders } = useFolders();
  const updateFolder = useUpdateFolder();
  const { t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null);

  const NAV_ITEMS = [
    { href: "/app/today", label: t("nav_today"), icon: CalendarDays },
    { href: "/app/unread", label: t("nav_unread"), icon: BookOpen },
    { href: "/app/saved", label: t("nav_saved"), icon: Bookmark },
  ];

  const BOTTOM_ITEMS = [
    { href: "/app/sources", label: t("nav_sources"), icon: Rss },
    { href: "/app/folders", label: t("nav_folders"), icon: Folder },
    { href: "/app/settings", label: t("nav_settings"), icon: Settings },
  ];

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function toggleFolder(id: string) {
    setExpandedFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function NavLink({
    href,
    label,
    icon: Icon,
  }: {
    href: string;
    label: string;
    icon: React.ElementType;
  }) {
    return (
      <Link
        href={href}
        onClick={onClose}
        className={cn(
          "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
          isActive(href)
            ? "bg-primary/10 text-primary font-medium"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <Icon className="w-4 h-4 flex-shrink-0" />
        {label}
      </Link>
    );
  }

  function SourceItem({ source }: { source: Source }) {
    const favicon = getFaviconUrl(source);
    return (
      <Link
        href={`/app/today?source_id=${source.id}`}
        onClick={onClose}
        className="flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
      >
        {favicon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={favicon}
            alt=""
            width={18}
            height={18}
            className="w-[18px] h-[18px] rounded-sm flex-shrink-0 object-contain"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <Rss className="w-[18px] h-[18px] flex-shrink-0 text-muted-foreground/50" />
        )}
        <span className="truncate text-xs">{source.title ?? source.feed_url}</span>
      </Link>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background border-r border-border w-64">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-border">
        <div className="bg-white rounded-xl px-3 py-2 inline-flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${basePath}/logo.png`}
            alt="Pulse Reader"
            className="h-56 w-auto object-contain"
          />
        </div>
      </div>

      {/* Main nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}

        {/* Folders section */}
        {(folders?.length ?? 0) > 0 && (
          <div className="mt-4 space-y-0.5">
            <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              {t("nav_folders_section")}
            </p>

            {(folders ?? []).map((folder) => {
              const expanded = expandedFolders[folder.id] ?? false;
              const sources = folder.sources ?? [];
              const hasMultiple = sources.length > 1;
              const folderColor = folder.color ?? undefined;

              return (
                <div key={folder.id} className="relative">
                  {/* Color picker */}
                  {colorPickerFor === folder.id && (
                    <ColorPicker
                      current={folder.color}
                      onSelect={(color) =>
                        updateFolder.mutate({ id: folder.id, color })
                      }
                      onClose={() => setColorPickerFor(null)}
                    />
                  )}

                  {/* Folder row */}
                  <div className="flex items-center gap-1 group">
                    {/* Toggle arrow */}
                    {hasMultiple ? (
                      <button
                        onClick={() => toggleFolder(folder.id)}
                        className="flex-shrink-0 p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <ChevronRight
                          className={cn(
                            "w-4 h-4 transition-transform duration-150",
                            expanded && "rotate-90"
                          )}
                        />
                      </button>
                    ) : (
                      <span className="w-[24px] flex-shrink-0" />
                    )}

                    {/* Folder color dot — abre o picker */}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        setColorPickerFor(
                          colorPickerFor === folder.id ? null : folder.id
                        );
                      }}
                      className="flex-shrink-0 rounded-full transition-transform hover:scale-110"
                      title="Alterar cor"
                    >
                      <Folder
                        className="w-5 h-5"
                        style={{
                          color: folderColor ?? "currentColor",
                          fill: folderColor ?? "transparent",
                        }}
                      />
                    </button>

                    {/* Folder link */}
                    <Link
                      href={`/app/today?folder_id=${folder.id}`}
                      onClick={onClose}
                      className="flex-1 py-1.5 pr-2 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors truncate font-medium min-w-0"
                    >
                      {folder.name}
                    </Link>
                  </div>

                  {/* Sources dropdown */}
                  {(expanded && hasMultiple) && (
                    <div className="ml-6 mt-0.5 space-y-0.5">
                      {sources.map((source) => (
                        <SourceItem key={source.id} source={source} />
                      ))}
                    </div>
                  )}

                  {/* Fonte única */}
                  {!hasMultiple && sources.length === 1 && (
                    <div className="ml-6 mt-0.5">
                      <SourceItem source={sources[0]} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </nav>

      {/* Bottom nav */}
      <div className="px-2 py-2 border-t border-border space-y-0.5">
        {BOTTOM_ITEMS.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}
        {isAdmin && (
          <Link
            href="/admin"
            onClick={onClose}
            className={cn(
              "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
              isActive("/admin")
                ? "bg-blue-500/10 text-blue-400 font-medium"
                : "text-blue-400/70 hover:bg-muted hover:text-blue-400"
            )}
          >
            <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
            Admin
          </Link>
        )}
        {/* Theme toggle */}
        <div className="flex gap-1 px-1 py-1 rounded-lg bg-muted">
          <button
            onClick={() => setTheme("light")}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors",
              mounted && theme === "light"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Sun className="w-3.5 h-3.5" />
            Claro
          </button>
          <button
            onClick={() => setTheme("dark")}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-colors",
              mounted && theme === "dark"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Moon className="w-3.5 h-3.5" />
            Escuro
          </button>
        </div>

        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {t("nav_signout")}
        </button>
      </div>
    </div>
  );
}
