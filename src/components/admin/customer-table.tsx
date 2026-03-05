"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { StatusBadge } from "./status-badge";
import { CustomerModal, type Customer } from "./customer-modal";

const FILTERS = [
  { value: "all",      label: "Todos" },
  { value: "active",   label: "Ativos" },
  { value: "trialing", label: "Trial" },
  { value: "past_due", label: "Inadimplentes" },
  { value: "canceled", label: "Cancelados" },
];

function planLabel(plan: string) {
  if (plan === "annual") return "Anual";
  if (plan === "monthly") return "Mensal";
  return "Gratuito";
}

function fmtDate(date: string | null) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

export function CustomerTable() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Customer | null>(null);

  const pageSize = 25;
  const totalPages = Math.ceil(total / pageSize);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      filter,
      search,
      sortBy,
      sortDir,
    });
    const res = await fetch(`/api/admin/customers?${params}`);
    const data = await res.json();
    setCustomers(data.customers ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  }, [page, filter, search, sortBy, sortDir]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  function handleSort(col: string) {
    if (sortBy === col) {
      setSortDir((d) => d === "asc" ? "desc" : "asc");
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  }

  function SortIcon({ col }: { col: string }) {
    if (sortBy !== col) return <ChevronUp size={12} className="opacity-20" />;
    return sortDir === "asc"
      ? <ChevronUp size={12} className="text-blue-400" />
      : <ChevronDown size={12} className="text-blue-400" />;
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar por nome ou email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => { setFilter(f.value); setPage(1); }}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition ${
                filter === f.value
                  ? "bg-blue-600 text-white"
                  : "bg-[#1a1a1a] border border-white/10 text-gray-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#141414] border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-gray-400">
                <th className="text-left px-4 py-3 font-medium">
                  <button className="flex items-center gap-1" onClick={() => handleSort("name")}>
                    Nome <SortIcon col="name" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-medium">Email</th>
                <th className="text-left px-4 py-3 font-medium">
                  <button className="flex items-center gap-1" onClick={() => handleSort("plan")}>
                    Plano <SortIcon col="plan" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-medium">
                  <button className="flex items-center gap-1" onClick={() => handleSort("subscription_status")}>
                    Status <SortIcon col="subscription_status" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-medium">
                  <button className="flex items-center gap-1" onClick={() => handleSort("trial_ends_at")}>
                    Vencimento <SortIcon col="trial_ends_at" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-medium">
                  <button className="flex items-center gap-1" onClick={() => handleSort("created_at")}>
                    Cadastro <SortIcon col="created_at" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-gray-500">
                    Carregando...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-gray-500">
                    Nenhum cliente encontrado
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelected(c)}
                    className="border-t border-white/5 hover:bg-white/5 cursor-pointer transition"
                  >
                    <td className="px-4 py-3 text-white font-medium">
                      {c.name ?? <span className="text-gray-500 italic">sem nome</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-400">{c.email ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-300">{planLabel(c.plan)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.subscription_status} />
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      {c.subscription_ends_at
                        ? fmtDate(c.subscription_ends_at)
                        : fmtDate(c.trial_ends_at)}
                    </td>
                    <td className="px-4 py-3 text-gray-400">{fmtDate(c.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="border-t border-white/10 px-4 py-3 flex items-center justify-between text-sm text-gray-400">
            <span>{total} clientes</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1 rounded hover:text-white disabled:opacity-30 transition"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-white">{page} / {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1 rounded hover:text-white disabled:opacity-30 transition"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <CustomerModal customer={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
