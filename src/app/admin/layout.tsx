import { redirect } from "next/navigation";
import { createClient, createServiceClientDirect } from "@/lib/supabase/server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login?redirectTo=/admin");

  // Usa service client para bypassar RLS e ler is_admin diretamente
  const service = createServiceClientDirect();
  const { data: profile } = await service
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .single();

  if (!profile?.is_admin) redirect("/app/today");

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold text-white">Pulse Reader</span>
          <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full font-medium">Admin</span>
        </div>
        <a href="/app/today" className="text-sm text-gray-400 hover:text-white transition">
          ← Voltar ao app
        </a>
      </header>
      <main className="px-6 py-8 max-w-7xl mx-auto">
        {children}
      </main>
    </div>
  );
}
