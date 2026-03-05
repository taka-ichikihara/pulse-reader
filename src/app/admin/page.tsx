import { createClient } from "@/lib/supabase/server";
import { MetricCard } from "@/components/admin/metric-card";
import { CustomerTable } from "@/components/admin/customer-table";

const MONTHLY_PRICE = 29;
const ANNUAL_PRICE_PER_MONTH = 249 / 12;

export default async function AdminPage() {
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("subscription_status, plan")
    .neq("is_admin", true);

  const all = profiles ?? [];
  const active = all.filter((p) => p.subscription_status === "active");
  const trialing = all.filter((p) => p.subscription_status === "trialing");
  const pastDue = all.filter((p) => p.subscription_status === "past_due");

  const mrr = active.reduce((sum, p) => {
    return sum + (p.plan === "annual" ? ANNUAL_PRICE_PER_MONTH : MONTHLY_PRICE);
  }, 0);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 text-sm mt-1">Visão geral das assinaturas do Pulse Reader</p>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <MetricCard
          title="MRR"
          value={`R$ ${mrr.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
          subtitle="Receita mensal recorrente"
          accent="green"
        />
        <MetricCard
          title="Assinantes ativos"
          value={active.length}
          subtitle={`${all.length} total de usuários`}
          accent="blue"
        />
        <MetricCard
          title="Em trial"
          value={trialing.length}
          subtitle="Período gratuito de 7 dias"
          accent="yellow"
        />
        <MetricCard
          title="Inadimplentes"
          value={pastDue.length}
          subtitle="Pagamento falhou"
          accent={pastDue.length > 0 ? "red" : "default"}
        />
      </div>

      {/* Customer table */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Clientes</h2>
        <CustomerTable />
      </div>
    </div>
  );
}
