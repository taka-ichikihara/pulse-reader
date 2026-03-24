import { redirect } from "next/navigation";
import Link from "next/link";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerUser();
  if (!user) redirect("/login?redirectTo=/admin");

  const rows = await db`SELECT is_admin FROM profiles WHERE id = ${user.id} LIMIT 1`;
  if (!rows[0]?.is_admin) redirect("/app/today");

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold text-white">Pulse Reader</span>
          <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full font-medium">Admin</span>
        </div>
        <Link href="/app/today" className="text-sm text-gray-400 hover:text-white transition">
          ← Voltar ao app
        </Link>
      </header>
      <main className="px-6 py-8 max-w-7xl mx-auto">
        {children}
      </main>
    </div>
  );
}
