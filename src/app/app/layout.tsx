import { redirect } from "next/navigation";
import Link from "next/link";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/sidebar";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { LanguageProvider } from "@/contexts/language-context";
import { TrialBanner } from "@/components/trial-banner";
import { NotificationBell } from "@/components/notification-bell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  if (!user) redirect("/login");

  const rows = await db`
    SELECT subscription_status, trial_ends_at, is_admin
    FROM profiles WHERE id = ${user.id} LIMIT 1
  `;
  const profile = rows[0] ?? null;
  const isAdmin = profile?.is_admin === true;

  if (profile && !isAdmin) {
    const status = profile.subscription_status as string;
    const trialEndsAt = profile.trial_ends_at ? new Date(profile.trial_ends_at as string) : null;
    const blocked =
      status === "canceled" ||
      (status === "trialing" && trialEndsAt !== null && trialEndsAt < new Date());
    if (blocked) redirect("/pricing?expired=true");
  }

  const trialDaysLeft =
    profile?.subscription_status === "trialing" && profile?.trial_ends_at
      ? Math.ceil((new Date(profile.trial_ends_at as string).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : 0;

  return (
    <LanguageProvider>
      <div className="flex flex-col h-screen overflow-hidden bg-[#0a0a12]">
        {/* Fixed Top Header */}
        <header className="fixed top-0 w-full flex justify-between items-center px-6 h-16 bg-[#0a0a12]/90 backdrop-blur-md border-b border-[#ff2d78]/30 z-50 shadow-[0_0_15px_rgba(255,45,120,0.1)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 border-2 border-[#ff2d78] rounded-lg flex items-center justify-center bg-[#111118] shadow-[0_0_10px_rgba(255,45,120,0.4)]">
              <span className="font-headline text-2xl font-black text-[#ff2d78]" style={{textShadow: '0 0 8px currentColor'}}>P</span>
            </div>
            <span className="text-xl font-black text-[#ff2d78] font-headline tracking-tighter" style={{filter: 'drop-shadow(0 0 8px rgba(255,45,120,0.8))'}}>PULSE READER</span>
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell />
            <Link href="/app/settings" className="p-2 text-slate-400 hover:text-[#00ffcc] transition-all duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </Link>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden pt-16">
          {/* Desktop sidebar */}
          <aside className="hidden md:flex flex-shrink-0">
            <Sidebar isAdmin={isAdmin} />
          </aside>

          {/* Main content */}
          <main className="flex-1 overflow-y-auto relative pb-16 md:pb-0">
            {/* Scanline overlay */}
            <div className="fixed inset-0 pointer-events-none z-[-1]" style={{background: 'linear-gradient(to bottom, transparent 50%, rgba(255, 45, 120, 0.02) 50%)', backgroundSize: '100% 4px'}} />
            {trialDaysLeft > 0 && <TrialBanner daysLeft={trialDaysLeft} />}
            <div className="mx-auto max-w-7xl px-6 py-6">
              {children}
            </div>
          </main>
        </div>

        {/* Mobile bottom nav + hamburger drawer */}
        <MobileBottomNav isAdmin={isAdmin} />
      </div>
    </LanguageProvider>
  );
}
