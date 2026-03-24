"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, BookOpen, Plus, Menu, X } from "lucide-react";
import { Sidebar } from "./sidebar";
import { cn } from "@/lib/utils";

interface MobileBottomNavProps {
  isAdmin?: boolean;
}

export function MobileBottomNav({ isAdmin }: MobileBottomNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const linkClass = (active: boolean) =>
    cn(
      "flex flex-col items-center gap-1 transition-colors",
      active ? "text-[#ff2d78]" : "text-slate-400"
    );

  return (
    <>
      {/* Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 w-full bg-[#0a0a12]/95 backdrop-blur-md border-t border-[#ff2d78]/20 flex justify-around items-center h-16 z-50">
        <Link href="/app/today" className={linkClass(isActive("/app/today"))}>
          <CalendarDays size={20} />
          <span className="text-[9px] font-label uppercase">Hoje</span>
        </Link>

        <Link href="/app/unread" className={linkClass(isActive("/app/unread"))}>
          <BookOpen size={20} />
          <span className="text-[9px] font-label uppercase">Não lidos</span>
        </Link>

        {/* Add Source */}
        <Link
          href="/app/sources"
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-[#00ffcc] transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-[#ff2d78]/15 border border-[#ff2d78]/40 flex items-center justify-center shadow-[0_0_8px_rgba(255,45,120,0.3)]">
            <Plus size={18} className="text-[#ff2d78]" />
          </div>
        </Link>

        <Link href="/app/saved" className={linkClass(isActive("/app/saved"))}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
          <span className="text-[9px] font-label uppercase">Salvos</span>
        </Link>

        {/* Hamburger → full sidebar */}
        <button
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-[#00ffcc] transition-colors"
          aria-label="Abrir menu"
        >
          <Menu size={20} />
          <span className="text-[9px] font-label uppercase">Menu</span>
        </button>
      </nav>

      {/* Drawer overlay */}
      {drawerOpen && (
        <>
          <div
            className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="md:hidden fixed inset-y-0 left-0 z-50 flex flex-col shadow-2xl">
            <div className="absolute top-3 right-3 z-10">
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-md hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <Sidebar onClose={() => setDrawerOpen(false)} isAdmin={isAdmin} />
          </div>
        </>
      )}
    </>
  );
}
