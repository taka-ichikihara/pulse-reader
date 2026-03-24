"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "/app/today";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error: authErr } = await signIn.email({ email, password });

    setLoading(false);

    if (authErr) {
      setError(authErr.message ?? "Erro ao autenticar");
      return;
    }

    router.push(redirectTo);
    router.refresh();
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    setError(null);
    await signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}${BASE_PATH}/app/today`,
    });
    setGoogleLoading(false);
  }

  return (
    <div className="bg-[#141422] border border-[#302840]/30 rounded-xl p-8 backdrop-blur-xl relative overflow-hidden">
      {/* Scanline overlay */}
      <div className="absolute inset-0 pointer-events-none scanline-overlay" />

      <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
        {/* Google Login */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={googleLoading || loading}
          className="w-full flex items-center justify-center gap-3 bg-[#28283e] border border-[#302840] hover:border-[#00ffcc]/50 hover:bg-[#1a1a2e] transition-all duration-300 py-3 rounded-lg group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" className="grayscale group-hover:grayscale-0 transition-all">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
            <path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
          </svg>
          <span className="font-label text-sm text-[#a098b0] group-hover:text-[#e8e0f0]">
            {googleLoading ? "Redirecionando…" : "Continuar com o Google"}
          </span>
        </button>

        {/* Divider */}
        <div className="flex items-center gap-4">
          <div className="h-px flex-1 bg-[#302840]/30" />
          <div className="h-px flex-1 bg-[#302840]/30" />
        </div>

        {/* Email Input */}
        <div className="relative group">
          <label className="font-label text-[11px] uppercase tracking-widest text-[#5a5068] group-focus-within:text-[#ff2d78] transition-colors ml-1 mb-1 block">
            Seu e-mail
          </label>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5a5068] group-focus-within:text-[#ff2d78] transition-colors" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4"/>
              <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/>
            </svg>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#0a0a12] border-b-2 border-[#302840] focus:border-[#ff2d78] focus:ring-0 text-[#e8e0f0] placeholder:text-[#5a5068]/50 pl-10 pr-4 py-3 rounded-t-lg transition-all outline-none"
              placeholder="cyber@pulse.net"
            />
          </div>
        </div>

        {/* Password Input */}
        <div className="relative group">
          <label className="font-label text-[11px] uppercase tracking-widest text-[#5a5068] group-focus-within:text-[#ff2d78] transition-colors ml-1 mb-1 block">
            Sua senha
          </label>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5a5068] group-focus-within:text-[#ff2d78] transition-colors" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0a0a12] border-b-2 border-[#302840] focus:border-[#ff2d78] focus:ring-0 text-[#e8e0f0] placeholder:text-[#5a5068]/50 pl-10 pr-10 py-3 rounded-t-lg transition-all outline-none"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5a5068] hover:text-[#00ffcc] transition-colors"
            >
              {showPassword ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Actions row */}
        <div className="flex items-center justify-between text-xs font-label">
          <label className="flex items-center gap-2 cursor-pointer text-[#a098b0] hover:text-[#e8e0f0] transition-colors">
            <input
              type="checkbox"
              className="w-4 h-4 rounded bg-[#28283e] border-[#302840] text-[#ff2d78] focus:ring-[#ff2d78] focus:ring-offset-[#141422]"
            />
            Manter sessão ativa
          </label>
          <a href="https://wa.me/5511995955869?text=Ol%C3%A1%2C%20preciso%20de%20ajuda%20para%20recuperar%20minha%20senha%20do%20Pulse%20Reader" target="_blank" rel="noopener noreferrer" className="text-[#00ffcc] hover:text-[#c0fff4] secondary-glow transition-all">
            Esqueceu o código?
          </a>
        </div>

        {/* Error */}
        {error && (
          <p className="text-sm text-[#ff4444] bg-[#3d0f0f] rounded-md px-3 py-2 border border-[#ff4444]/20">
            {error}
          </p>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || googleLoading}
          className="w-full relative group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="absolute -inset-0.5 bg-[#ff2d78] rounded-lg blur opacity-30 group-hover:opacity-60 transition duration-300" />
          <div className="relative w-full py-4 bg-[#0a0a12] border border-[#ff2d78]/50 text-[#ff2d78] font-headline font-bold uppercase tracking-widest text-sm rounded-lg hover:bg-[#ff2d78]/5 active:scale-[0.98] transition-all flex items-center justify-center gap-2">
            {loading ? "ENTRANDO…" : "INICIAR SESSÃO"}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/>
            </svg>
          </div>
        </button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 selection:bg-[#ff2d78]/30">
      <main className="w-full max-w-md">
        {/* Brand Identity */}
        <div className="flex flex-col items-center mb-10">
          <div className="relative mb-4">
            <div className="absolute inset-0 bg-[#ff2d78] blur-2xl opacity-20 rounded-full" />
            <div className="relative w-20 h-20 border-2 border-[#ff2d78] rounded-xl flex items-center justify-center bg-[#111118] shadow-[0_0_20px_rgba(255,45,120,0.4)]">
              <span className="font-headline text-5xl font-black text-[#ff2d78] neon-text-glow">P</span>
            </div>
          </div>
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-[#e8e0f0]">
            Pulse Reader
          </h1>
          <p className="font-label text-[#00ffcc] text-sm tracking-widest mt-2 uppercase secondary-glow">
            Tudo que importa. Nada que distrai.
          </p>
        </div>

        {/* Login Form */}
        <Suspense
          fallback={
            <div className="h-64 rounded-xl bg-[#141422] animate-pulse border border-[#302840]/30" />
          }
        >
          <LoginForm />
        </Suspense>

        {/* Footer */}
        <p className="text-center mt-8 text-[#a098b0] text-sm">
          Novo usuário?{" "}
          <Link
            href="/signup"
            className="font-label text-[#ff2d78] font-bold hover:text-[#ff80aa] transition-colors ml-1 neon-text-glow"
          >
            Criar Conta
          </Link>
        </p>
      </main>
    </div>
  );
}
