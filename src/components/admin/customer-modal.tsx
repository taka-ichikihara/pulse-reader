"use client";

import { X, Calendar, CreditCard, User } from "lucide-react";
import { StatusBadge } from "./status-badge";

export interface Customer {
  id: string;
  name: string | null;
  email: string | null;
  subscription_status: string;
  plan: string;
  trial_ends_at: string | null;
  subscription_ends_at: string | null;
  created_at: string;
}

function fmt(date: string | null) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("pt-BR", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function planLabel(plan: string) {
  return plan === "annual" ? "Anual (R$ 249/ano)" : plan === "monthly" ? "Mensal (R$ 29/mês)" : "Gratuito";
}

interface CustomerModalProps {
  customer: Customer;
  onClose: () => void;
}

export function CustomerModal({ customer, onClose }: CustomerModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#1a1a1a] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
        >
          <X size={20} />
        </button>

        <div className="mb-6">
          <h2 className="text-xl font-bold text-white">
            {customer.name ?? "Usuário sem nome"}
          </h2>
          <p className="text-gray-400 text-sm mt-0.5">{customer.email ?? "—"}</p>
          <div className="mt-3">
            <StatusBadge status={customer.subscription_status} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <CreditCard size={16} className="text-gray-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Plano</p>
              <p className="text-sm text-white">{planLabel(customer.plan)}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar size={16} className="text-gray-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Fim do trial</p>
              <p className="text-sm text-white">{fmt(customer.trial_ends_at)}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar size={16} className="text-gray-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Próxima cobrança</p>
              <p className="text-sm text-white">{fmt(customer.subscription_ends_at)}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <User size={16} className="text-gray-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Cliente desde</p>
              <p className="text-sm text-white">{fmt(customer.created_at)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
