"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Folder,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Rss,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/auth-client";
import { useFolders } from "@/hooks/use-folders";

interface SidebarProps {
  onClose?: () => void;
  isAdmin?: boolean;
}

export function Sidebar({ onClose, isAdmin }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: folders } = useFolders();
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  const NAV_TOP = [
    { href: "/app/today", label: "HOJE", icon: CalendarDays },
    { href: "/app/unread", label: "NÃO LIDOS", icon: BookOpen },
    { href: "/app/saved", label: "SALVOS", icon: Bookmark },
  ];

  const NAV_BOTTOM = [
    { href: "/app/sources", label: "FONTES", icon: Rss },
    { href: "/app/folders", label: "PASTAS", icon: Folder },
    { href: "/app/settings", label: "CONFIGURAÇÕES", icon: Settings },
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
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-3 px-3 py-2.5 rounded-md transition-all",
      "font-[family-name:var(--font-space-grotesk)] text-[10px] uppercase tracking-widest",
      active
        ? "text-[#ff2d78] border-l-2 border-[#ff2d78] bg-[#ff2d78]/10 drop-shadow-[0_0_8px_rgba(255,45,120,0.4)]"
        : "text-slate-500 hover:text-[#00ffcc] hover:bg-white/5 border-l-2 border-transparent"
    );

  return (
    <div className="flex flex-col h-full bg-[#0a0a12] border-r border-[#ff2d78]/20 w-64">
      {/* User Profile */}
      <div className="px-4 py-5 border-b border-[#ff2d78]/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#ff2d78]/50 bg-[#ff2d78]/10 flex items-center justify-center drop-shadow-[0_0_8px_rgba(255,45,120,0.3)]">
            <span className="text-[#ff2d78] text-sm font-bold font-[family-name:var(--font-space-grotesk)]">
              U
            </span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[#ff2d78] text-sm font-semibold truncate font-[family-name:var(--font-space-grotesk)]">
              Usuário
            </span>
            <span className="text-[10px] uppercase tracking-widest text-[#00ffcc] font-[family-name:var(--font-space-grotesk)]">
              STATUS: ELITE
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-1">
        {/* Top nav items */}
        {NAV_TOP.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={onClose} className={linkClass(isActive(href))}>
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </Link>
        ))}

        {/* ── Folders tree ── */}
        {folders && folders.length > 0 && (
          <div className="pt-3 pb-1">
            <p className="px-3 mb-2 text-[9px] font-[family-name:var(--font-space-grotesk)] uppercase tracking-[0.2em] text-[#5a5068]">
              Pastas
            </p>
            <div className="space-y-0.5">
              {folders.map((folder) => {
                const isOpen = expandedFolders.has(folder.id);
                const hasSources = folder.sources && folder.sources.length > 0;

                return (
                  <div key={folder.id}>
                    {/* Folder row */}
                    <button
                      onClick={() => toggleFolder(folder.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-md transition-all text-left group hover:bg-white/5"
                    >
                      <ChevronRight
                        className={cn(
                          "w-3 h-3 text-[#5a5068] transition-transform flex-shrink-0",
                          isOpen && "rotate-90",
                          !hasSources && "opacity-0"
                        )}
                      />
                      {isOpen ? (
                        <FolderOpen
                          className="w-3.5 h-3.5 flex-shrink-0"
                          style={{ color: folder.color ?? "#ff2d78" }}
                        />
                      ) : (
                        <Folder
                          className="w-3.5 h-3.5 flex-shrink-0"
                          style={{ color: folder.color ?? "#ff2d78" }}
                        />
                      )}
                      <span className="text-[10px] font-[family-name:var(--font-space-grotesk)] uppercase tracking-wider text-slate-400 group-hover:text-[#00ffcc] truncate">
                        {folder.name}
                      </span>
                    </button>

                    {/* Sources inside folder */}
                    {isOpen && hasSources && (
                      <div className="ml-5 pl-3 border-l border-[#302840] space-y-0.5">
                        {folder.sources.map((source) => (
                          <Link
                            key={source.id}
                            href={`/app/today?source_id=${source.id}`}
                            onClick={onClose}
                            className={cn(
                              "flex items-center gap-2 px-2 py-2 rounded-md hover:bg-white/5 transition-all group/src",
                              pathname === "/app/today" && new URLSearchParams(window?.location?.search).get("source_id") === source.id
                                ? "text-[#00ffcc] bg-[#00ffcc]/5"
                                : ""
                            )}
                          >
                            <Rss className="w-3.5 h-3.5 text-[#5a5068] group-hover/src:text-[#00ffcc] flex-shrink-0" />
                            <span className="text-[11px] font-[family-name:var(--font-space-grotesk)] text-[#a098b0] group-hover/src:text-[#00ffcc] truncate">
                              {source.title ?? source.feed_url.replace(/^https?:\/\//, "").split("/")[0]}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom nav items */}
        {NAV_BOTTOM.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={onClose} className={linkClass(isActive(href))}>
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </Link>
        ))}

        {isAdmin && (
          <a
            href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/admin`}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-md transition-all",
              "font-[family-name:var(--font-space-grotesk)] text-[10px] uppercase tracking-widest",
              "text-slate-500 hover:text-[#00ffcc] hover:bg-white/5 border-l-2 border-transparent"
            )}
          >
            <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
            ADMIN
          </a>
        )}
      </nav>

      {/* Sign Out */}
      <div className="px-2 py-3 border-t border-[#ff2d78]/10">
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md transition-all font-[family-name:var(--font-space-grotesk)] text-[10px] uppercase tracking-widest text-red-500 hover:bg-white/5"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          SAIR
        </button>
      </div>
    </div>
  );
}
