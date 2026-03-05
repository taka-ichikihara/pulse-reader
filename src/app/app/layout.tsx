import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebarToggle } from "@/components/mobile-sidebar";
import { LanguageProvider } from "@/contexts/language-context";
import { TrialBanner } from "@/components/trial-banner";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("subscription_status, trial_ends_at, is_admin")
    .eq("id", user.id)
    .single();

  const showTrialBanner =
    profile?.subscription_status === "trialing" && !!profile?.trial_ends_at;

  const isAdmin = profile?.is_admin === true;

  return (
    <LanguageProvider>
      <div className="flex flex-col h-screen overflow-hidden bg-background">
        {showTrialBanner && (
          <TrialBanner trialEndsAt={profile.trial_ends_at!} />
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
