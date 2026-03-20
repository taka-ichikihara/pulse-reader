import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebarToggle } from "@/components/mobile-sidebar";
import { LanguageProvider } from "@/contexts/language-context";
import { TrialBanner } from "@/components/trial-banner";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerUser();
  if (!user) redirect("/login");

  const rows = await db`
    SELECT subscription_status, trial_ends_at, is_admin
    FROM profiles WHERE id = ${user.id}::uuid LIMIT 1
  `;
  const profile = rows[0] ?? null;

  const isAdmin = profile?.is_admin === true;

  // Paywall check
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
      ? Math.ceil(
          (new Date(profile.trial_ends_at as string).getTime() - Date.now()) /
            (1000 * 60 * 60 * 24)
        )
      : 0;

  return (
    <LanguageProvider>
      <div className="flex flex-col h-screen overflow-hidden bg-background">
        {trialDaysLeft > 0 && (
          <TrialBanner daysLeft={trialDaysLeft} />
        )}
        <div className="flex flex-1 overflow-hidden">
          {/* Desktop sidebar */}
          <aside className="hidden md:flex flex-shrink-0">
            <Sidebar isAdmin={isAdmin} />
          </aside>

          {/* Mobile sidebar (drawer) */}
          <MobileSidebarToggle isAdmin={isAdmin} />

          {/* Main content */}
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-7xl px-4 py-6">
              {children}
            </div>
          </main>
        </div>
      </div>
    </LanguageProvider>
  );
}
