import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebarToggle } from "@/components/mobile-sidebar";
import { LanguageProvider } from "@/contexts/language-context";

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

  return (
    <LanguageProvider>
      <div className="flex h-screen overflow-hidden bg-background">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex flex-shrink-0">
          <Sidebar />
        </aside>

        {/* Mobile sidebar (drawer) */}
        <MobileSidebarToggle />

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 py-6">
            {children}
          </div>
        </main>
      </div>
    </LanguageProvider>
  );
}
