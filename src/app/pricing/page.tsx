"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Zap } from "lucide-react";

const features = [
  "Feeds RSS ilimitados",
  "Leitura organizada por pastas",
  "Artigos salvos",
  "Leitor sem distrações",
  "Suporte por WhatsApp",
];

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function PricingContent() {
  const [loading, setLoading] = useState<"monthly" | "annual" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const canceled = searchParams.get("canceled");
  const expired = searchParams.get("expired");

  async function handleCheckout(plan: "monthly" | "annual") {
    setLoading(plan);
    setError(null);
    try {
      const res = await fetch(`${BASE_PATH}/api/stripe/create-checkout-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error ?? "Erro ao iniciar checkout. Tente novamente.");
        setLoading(null);
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
      setLoading(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-white mb-4">Pulse Reader</h1>
        {expired && (
          <div className="mb-4 px-4 py-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-400 text-sm">
            Seu trial de 7 dias expirou. Escolha um plano para continuar.
          </div>
        )}
        {canceled && (
          <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            Sua assinatura foi cancelada. Reative quando quiser.
          </div>
        )}
        <p className="text-gray-400 text-lg">Comece grátis por 7 dias. Cancele quando quiser.</p>
        {error && (
          <div className="mt-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
        {/* Mensal */}
        <div className="relative bg-[#141414] border border-white/10 rounded-2xl p-8 flex flex-col">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-white mb-1">Mensal</h2>
            <p className="text-gray-400 text-sm">Flexibilidade total</p>
          </div>
          <div className="mb-6">
            <span className="text-4xl font-bold text-white">R$ 29</span>
            <span className="text-gray-400 ml-1">/mês</span>
          </div>
          <ul className="space-y-3 mb-8 flex-1">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-gray-300 text-sm">
                <Check size={16} className="text-green-500 shrink-0" />
                {f}
              </li>
            ))}
          </ul>
          <button
            onClick={() => handleCheckout("monthly")}
            disabled={loading !== null}
            className="w-full py-3 rounded-xl bg-white text-black font-semibold hover:bg-gray-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading === "monthly" ? "Aguarde..." : "Começar grátis 7 dias"}
          </button>
        </div>

        {/* Anual */}
        <div className="relative bg-[#141414] border border-blue-500/40 rounded-2xl p-8 flex flex-col">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <span className="bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
              <Zap size={12} /> Mais popular
            </span>
          </div>
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-white mb-1">Anual</h2>
            <p className="text-gray-400 text-sm">Economia de 28%</p>
          </div>
          <div className="mb-6">
            <span className="text-4xl font-bold text-white">R$ 249</span>
            <span className="text-gray-400 ml-1">/ano</span>
            <p className="text-green-400 text-sm mt-1">R$ 20,75/mês — economize R$ 99/ano</p>
          </div>
          <ul className="space-y-3 mb-8 flex-1">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-gray-300 text-sm">
                <Check size={16} className="text-green-500 shrink-0" />
                {f}
              </li>
            ))}
          </ul>
          <button
            onClick={() => handleCheckout("annual")}
            disabled={loading !== null}
            className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading === "annual" ? "Aguarde..." : "Começar grátis 7 dias"}
          </button>
        </div>
      </div>

      <p className="mt-8 text-gray-500 text-sm">
        Sem cobrança nos primeiros 7 dias. Cancele antes do trial acabar e não paga nada.
      </p>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense>
      <PricingContent />
    </Suspense>
  );
}
