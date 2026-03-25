"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Zap, Rss } from "lucide-react";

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
    <div className="min-h-screen bg-[#0a0a12] flex flex-col relative overflow-hidden">
      {/* Scanline overlay */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background: "linear-gradient(to bottom, transparent 50%, rgba(255,45,120,0.015) 50%)",
          backgroundSize: "100% 4px",
        }}
      />

      {/* Grid background */}
      <div
        className="fixed inset-0 pointer-events-none z-0 opacity-[0.03]"
        style={{
          backgroundImage: "linear-gradient(#ff2d78 1px, transparent 1px), linear-gradient(90deg, #ff2d78 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Header */}
      <header className="relative z-10 w-full flex items-center justify-between px-6 h-16 border-b border-[#ff2d78]/20 bg-[#0a0a12]/80 backdrop-blur-md">
        <Link href={`${BASE_PATH}/login`} className="flex items-center gap-3">
          <div className="w-9 h-9 border-2 border-[#ff2d78] rounded-lg flex items-center justify-center bg-[#111118] shadow-[0_0_10px_rgba(255,45,120,0.4)]">
            <span className="font-black text-xl text-[#ff2d78]" style={{ textShadow: "0 0 8px currentColor" }}>P</span>
          </div>
          <span className="text-lg font-black text-[#ff2d78] tracking-tighter" style={{ filter: "drop-shadow(0 0 8px rgba(255,45,120,0.8))" }}>
            PULSE READER
          </span>
        </Link>
        <Link
          href={`${BASE_PATH}/login`}
          className="font-label text-[11px] uppercase tracking-widest text-[#5a5068] hover:text-[#00ffcc] transition-colors"
        >
          Já tenho conta →
        </Link>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-16">

        {/* Heading */}
        <div className="text-center mb-12 max-w-xl">
          <div className="inline-flex items-center gap-2 mb-4 px-3 py-1.5 rounded-full border border-[#ff2d78]/30 bg-[#ff2d78]/5">
            <Rss size={12} className="text-[#ff2d78]" />
            <span className="font-label text-[10px] uppercase tracking-widest text-[#ff2d78]">Planos de acesso</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-black text-[#e8e0f0] mb-4 leading-tight">
            Seu feed,{" "}
            <span className="text-[#ff2d78]" style={{ filter: "drop-shadow(0 0 12px rgba(255,45,120,0.6))" }}>
              sem ruído
            </span>
          </h1>
          <p className="text-[#a098b0] text-lg">
            Comece grátis por 7 dias. Cancele quando quiser.
          </p>

          {/* Alerts */}
          {expired && (
            <div className="mt-5 px-4 py-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-400 text-sm">
              ⚠ Seu trial de 7 dias expirou. Escolha um plano para continuar.
            </div>
          )}
          {canceled && (
            <div className="mt-5 px-4 py-3 bg-[#ff2d78]/10 border border-[#ff2d78]/30 rounded-lg text-[#ff2d78] text-sm">
              Sua assinatura foi cancelada. Reative quando quiser.
            </div>
          )}
          {error && (
            <div className="mt-5 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">

          {/* Mensal */}
          <div className="relative bg-[#141422] border border-[#302840] hover:border-[#ff2d78]/40 rounded-2xl p-8 flex flex-col transition-all duration-300 group">
            {/* Corner accent */}
            <div className="absolute top-0 left-0 w-16 h-16 overflow-hidden rounded-tl-2xl pointer-events-none">
              <div className="absolute -top-8 -left-8 w-16 h-16 bg-[#ff2d78]/10 rotate-45" />
            </div>

            <div className="mb-6">
              <p className="font-label text-[10px] uppercase tracking-widest text-[#5a5068] mb-1">Plano</p>
              <h2 className="text-2xl font-black text-[#e8e0f0]">Mensal</h2>
              <p className="text-[#5a5068] text-sm mt-1">Flexibilidade total</p>
            </div>

            <div className="mb-6">
              <div className="flex items-end gap-1">
                <span className="text-5xl font-black text-[#e8e0f0]">R$&nbsp;29</span>
                <span className="text-[#5a5068] mb-1.5">/mês</span>
              </div>
            </div>

            <ul className="space-y-3 mb-8 flex-1">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-[#a098b0] text-sm">
                  <Check size={15} className="text-[#ff2d78] shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleCheckout("monthly")}
              disabled={loading !== null}
              className="w-full py-3.5 rounded-xl bg-[#ff2d78]/10 border border-[#ff2d78]/40 text-[#ff2d78] font-bold text-sm uppercase tracking-widest hover:bg-[#ff2d78] hover:text-white hover:shadow-[0_0_20px_rgba(255,45,120,0.4)] transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading === "monthly" ? "Aguarde..." : "Começar grátis 7 dias"}
            </button>
          </div>

          {/* Anual — destaque */}
          <div className="relative bg-[#141422] border border-[#00ffcc]/30 hover:border-[#00ffcc]/60 rounded-2xl p-8 flex flex-col transition-all duration-300 shadow-[0_0_30px_rgba(0,255,204,0.08)]">
            {/* Glow top */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00ffcc]/50 to-transparent" />

            {/* Badge */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
              <span className="inline-flex items-center gap-1.5 bg-[#00ffcc] text-[#0a0a12] text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-[0_0_12px_rgba(0,255,204,0.5)]">
                <Zap size={10} /> Mais popular
              </span>
            </div>

            <div className="mb-6">
              <p className="font-label text-[10px] uppercase tracking-widest text-[#5a5068] mb-1">Plano</p>
              <h2 className="text-2xl font-black text-[#e8e0f0]">Anual</h2>
              <p className="text-[#00ffcc] text-sm mt-1">Economia de 28%</p>
            </div>

            <div className="mb-6">
              <div className="flex items-end gap-1">
                <span className="text-5xl font-black text-[#e8e0f0]">R$&nbsp;249</span>
                <span className="text-[#5a5068] mb-1.5">/ano</span>
              </div>
              <p className="text-[#00ffcc]/80 text-xs mt-1.5 font-label uppercase tracking-wider">
                R$ 20,75/mês — economize R$ 99/ano
              </p>
            </div>

            <ul className="space-y-3 mb-8 flex-1">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-[#a098b0] text-sm">
                  <Check size={15} className="text-[#00ffcc] shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleCheckout("annual")}
              disabled={loading !== null}
              className="w-full py-3.5 rounded-xl bg-[#00ffcc] text-[#0a0a12] font-black text-sm uppercase tracking-widest hover:bg-[#00ffcc]/90 hover:shadow-[0_0_24px_rgba(0,255,204,0.5)] transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading === "annual" ? "Aguarde..." : "Começar grátis 7 dias"}
            </button>
          </div>
        </div>

        <p className="mt-8 font-label text-[11px] uppercase tracking-widest text-[#5a5068] text-center">
          Sem cobrança nos primeiros 7 dias — cancele antes e não paga nada
        </p>
      </main>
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
