"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  CloudUpload,
  Download,
  Globe,
  Loader2,
  Palette,
  Pencil,
  User,
} from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import type { Lang } from "@/lib/i18n";
import { cn, basePath } from "@/lib/utils";
import { useSession, updateUser } from "@/lib/auth-client";

/* ── localStorage keys ── */
const LS_BIO = "pulse-bio";
const LS_AVATAR = "pulse-avatar";
const LS_NEON_GLOW = "pulse-neon-glow";
const LS_GRID_TEXTURE = "pulse-grid-texture";
const LS_ACCENT_COLOR = "pulse-accent-color";

function lsGet(key: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  return localStorage.getItem(key) ?? fallback;
}

export default function SettingsPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const { data: session } = useSession();
  const sessionUser = session?.user ?? null;

  /* ── Profile state ── */
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [sessionAvatar, setSessionAvatar] = useState("");

  /* ── Visual prefs state ── */
  const [neonGlow, setNeonGlow] = useState(true);
  const [gridTexture, setGridTexture] = useState(false);
  const [accentColor, setAccentColor] = useState("#ff2d78");

  /* ── OPML state ── */
  const [importResult, setImportResult] = useState<{
    imported: number;
    duplicates: number;
    errors: number;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  /* ── Save state ── */
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const { lang, setLang } = useLanguage();

  /* Load profile from session + localStorage on mount */
  useEffect(() => {
    if (sessionUser) {
      setName(sessionUser.name ?? "");
      setEmail(sessionUser.email ?? "");
      setSessionAvatar((sessionUser as { image?: string }).image ?? "");
    }
    setBio(lsGet(LS_BIO, ""));
    setAvatarUrl(lsGet(LS_AVATAR, ""));
    setNeonGlow(lsGet(LS_NEON_GLOW, "true") === "true");
    setGridTexture(lsGet(LS_GRID_TEXTURE, "false") === "true");
    setAccentColor(lsGet(LS_ACCENT_COLOR, "#ff2d78"));
  }, [sessionUser]);

  const displayAvatar = avatarUrl || sessionAvatar;

  /* ── Avatar file picker ── */
  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("A imagem deve ter no máximo 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setAvatarUrl(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  /* ── OPML import ── */
  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportResult(null);
    setImportError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${basePath}/api/opml/import`, { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Import failed");
      setImportResult(json.data);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Falha ao importar");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  /* ── OPML export ── */
  function handleExport() {
    window.open(`${basePath}/api/opml/export`, "_blank");
  }

  /* ── Save all changes ── */
  async function handleSave() {
    setSaving(true);
    setSaved(false);

    try {
      // 1. Update name via better-auth (persisted in DB)
      if (sessionUser && name !== (sessionUser.name ?? "")) {
        await updateUser({ name });
      }

      // 2. Update avatar via better-auth if changed
      if (avatarUrl && avatarUrl !== sessionAvatar) {
        await updateUser({ image: avatarUrl });
      }

      // 3. Persist bio + visual prefs to localStorage
      localStorage.setItem(LS_BIO, bio);
      if (avatarUrl) localStorage.setItem(LS_AVATAR, avatarUrl);
      localStorage.setItem(LS_NEON_GLOW, String(neonGlow));
      localStorage.setItem(LS_GRID_TEXTURE, String(gridTexture));
      localStorage.setItem(LS_ACCENT_COLOR, accentColor);

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      alert("Erro ao salvar alterações. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  const accentColors = [
    { color: "#ff2d78", label: "Neon Pink" },
    { color: "#00ffcc", label: "Cyan" },
    { color: "#ffe04a", label: "Yellow" },
    { color: "#a855f6", label: "Purple" },
  ];

  return (
    <div className="space-y-10">
      {/* ── Page header ── */}
      <header>
        <h1 className="text-3xl md:text-4xl font-headline font-extrabold text-[#e8e0f0] tracking-tight mb-2">
          Configurações do{" "}
          <span className="text-[#ff2d78]" style={{ textShadow: "0 0 8px currentColor" }}>
            Sistema
          </span>
        </h1>
        <p className="text-[#a098b0]">
          Configure suas preferências de feed neural e dados de perfil.
        </p>
      </header>

      {/* ── Settings grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ── LEFT COLUMN (8 cols) ── */}
        <div className="lg:col-span-8 space-y-8">
          {/* Profile section */}
          <section
            className="bg-[#141422] p-8 rounded-xl relative overflow-hidden group"
            style={{
              border: "1px solid rgba(255, 45, 120, 0.2)",
              boxShadow: "inset 0 0 12px rgba(255, 45, 120, 0.05)",
            }}
          >
            <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <User className="w-20 h-20 text-[#5a5068]" />
            </div>

            <h2 className="text-xl font-headline font-bold mb-6 flex items-center gap-2 relative z-10">
              <User className="w-5 h-5 text-[#ff2d78]" />
              <span className="text-[#e8e0f0]">Perfil de Usuário</span>
            </h2>

            <div className="flex flex-col md:flex-row gap-8 items-start relative z-10">
              {/* Avatar */}
              <div className="relative">
                <div
                  className="w-32 h-32 rounded-xl overflow-hidden border-2 border-[#ff2d78]/50 flex-shrink-0"
                  style={{ boxShadow: "0 0 20px rgba(255, 45, 120, 0.2)" }}
                >
                  {displayAvatar ? (
                    <Image
                      src={displayAvatar}
                      alt={name || email}
                      width={128}
                      height={128}
                      className="w-full h-full object-cover"
                      unoptimized={displayAvatar.startsWith("data:")}
                    />
                  ) : (
                    <div className="w-full h-full bg-[#1e1e30] flex items-center justify-center">
                      <User className="w-12 h-12 text-[#5a5068]" />
                    </div>
                  )}
                </div>
                <input
                  ref={avatarRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <button
                  onClick={() => avatarRef.current?.click()}
                  className="absolute -bottom-2 -right-2 bg-[#0a0a12] border border-[#ff2d78]/50 p-2 rounded-lg text-[#ff2d78] hover:bg-[#ff2d78] hover:text-white transition-all"
                  title="Alterar avatar"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Form fields */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                <div className="space-y-2">
                  <label className="text-[10px] font-label uppercase tracking-widest text-[#5a5068]">
                    Alias do Protocolo
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#0a0a12] border-b-2 border-[#302840] focus:border-[#ff2d78] focus:outline-none py-2 text-[#e8e0f0] transition-all font-body"
                    placeholder="Seu nome..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-label uppercase tracking-widest text-[#5a5068]">
                    Link Neural (E-mail)
                  </label>
                  <input
                    type="email"
                    value={email}
                    readOnly
                    className="w-full bg-[#0a0a12] border-b-2 border-[#302840] py-2 text-[#a098b0] font-body cursor-not-allowed"
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-[10px] font-label uppercase tracking-widest text-[#5a5068]">
                    Bio Transmissão
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Navegando pela dispersão digital..."
                    className="w-full bg-[#0a0a12] border-b-2 border-[#302840] focus:border-[#ff2d78] focus:outline-none py-2 text-[#e8e0f0] font-body resize-none transition-all"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* OPML Operations */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Import */}
            <div
              className="bg-[#141422] p-6 rounded-xl group hover:border-[#00ffcc]/40 transition-all"
              style={{ border: "1px solid rgba(0, 255, 204, 0.2)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <CloudUpload className="w-7 h-7 text-[#00ffcc]" />
                <span className="text-[10px] font-label text-[#5a5068] uppercase tracking-tighter">
                  Formato: .OPML
                </span>
              </div>
              <h3 className="text-lg font-headline font-bold text-[#e8e0f0] mb-2">
                Importar Assinaturas
              </h3>
              <p className="text-sm text-[#a098b0] mb-6">
                Migre sua arquitetura de feeds existente de outro nó.
              </p>

              <input
                ref={fileRef}
                type="file"
                accept=".opml,.xml,application/xml,text/xml"
                className="hidden"
                onChange={handleImport}
              />

              <button
                onClick={() => fileRef.current?.click()}
                disabled={importing}
                className="w-full py-3 border border-[#00ffcc]/40 text-[#00ffcc] font-label text-xs font-bold uppercase tracking-widest hover:bg-[#00ffcc]/10 hover:shadow-[0_0_12px_rgba(0,255,204,0.2)] transition-all disabled:opacity-50"
              >
                {importing ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin inline mr-2" />
                    Importando…
                  </>
                ) : (
                  "Inicializar Importação"
                )}
              </button>

              {importResult && (
                <div className="mt-3 p-3 rounded-lg bg-[#00ffcc]/10 text-[#00ffcc] text-xs font-label">
                  Importado: {importResult.imported} | Duplicados: {importResult.duplicates} |
                  Erros: {importResult.errors}
                </div>
              )}
              {importError && (
                <p className="mt-3 text-xs text-[#ff4444] font-label">{importError}</p>
              )}
            </div>

            {/* Export */}
            <div
              className="bg-[#141422] p-6 rounded-xl group hover:border-[#ffe04a]/40 transition-all"
              style={{ border: "1px solid rgba(255, 224, 74, 0.2)" }}
            >
              <div className="flex items-center justify-between mb-4">
                <Download className="w-7 h-7 text-[#ffe04a]" />
                <span className="text-[10px] font-label text-[#5a5068] uppercase tracking-tighter">
                  Status: Pronto
                </span>
              </div>
              <h3 className="text-lg font-headline font-bold text-[#e8e0f0] mb-2">
                Exportar Assinaturas
              </h3>
              <p className="text-sm text-[#a098b0] mb-6">
                Faça backup do seu manifesto de inscrição para sincronização externa.
              </p>
              <button
                onClick={handleExport}
                className="w-full py-3 border border-[#ffe04a]/40 text-[#ffe04a] font-label text-xs font-bold uppercase tracking-widest hover:bg-[#ffe04a]/10 hover:shadow-[0_0_12px_rgba(255,224,74,0.2)] transition-all"
              >
                Gerar OPML
              </button>
            </div>
          </section>
        </div>

        {/* ── RIGHT COLUMN (4 cols) ── */}
        <div className="lg:col-span-4 space-y-8">
          {/* Language & Region */}
          <section className="bg-[#141422] p-6 rounded-xl border border-[#302840]">
            <h2 className="text-lg font-headline font-bold mb-6 flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#00ffcc]" />
              <span className="text-[#e8e0f0]">Idioma e Região</span>
            </h2>
            <div className="space-y-3">
              {([
                { value: "pt-BR" as Lang, label: "Português (BR)", code: "PT" },
                { value: "en" as Lang, label: "English", code: "EN" },
              ]).map((l) => {
                const isActive = lang === l.value;
                return (
                  <button
                    key={l.value}
                    onClick={() => setLang(l.value)}
                    className={cn(
                      "w-full flex items-center justify-between p-4 rounded-lg transition-all text-left",
                      isActive
                        ? "bg-[#0a0a12] border border-[#ff2d78]/30"
                        : "bg-[#0a0a12] border border-[#302840]/30 hover:border-[#00ffcc]/30 opacity-60 hover:opacity-80"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-5 bg-[#1e1e30] rounded flex items-center justify-center text-[10px] font-bold text-[#a098b0] font-label">
                        {l.code}
                      </span>
                      <span className="text-sm text-[#e8e0f0]">{l.label}</span>
                    </div>
                    <div
                      className={cn(
                        "w-5 h-5 rounded-full border-2 flex items-center justify-center",
                        isActive ? "border-[#ff2d78]" : "border-[#302840]"
                      )}
                    >
                      {isActive && (
                        <div
                          className="w-2.5 h-2.5 bg-[#ff2d78] rounded-full"
                          style={{ boxShadow: "0 0 8px #ff2d78" }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Visual Preferences */}
          <section className="bg-[#141422] p-6 rounded-xl border border-[#302840] relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                background:
                  "linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.25) 50%), linear-gradient(90deg, rgba(255,0,0,0.06), rgba(0,255,0,0.02), rgba(0,0,255,0.06))",
                backgroundSize: "100% 2px, 3px 100%",
              }}
            />

            <h2 className="text-lg font-headline font-bold mb-6 flex items-center gap-2 relative z-10">
              <Palette className="w-5 h-5 text-[#ffe04a]" />
              <span className="text-[#e8e0f0]">Núcleo Visual</span>
            </h2>

            <div className="space-y-6 relative z-10">
              {/* Neon Glow Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#e8e0f0]">Efeitos de Brilho Neon</p>
                  <p className="text-[10px] text-[#5a5068] uppercase font-label">
                    Intensivo em GPU
                  </p>
                </div>
                <button
                  onClick={() => setNeonGlow(!neonGlow)}
                  className={cn(
                    "w-12 h-6 rounded-full relative flex items-center px-1 transition-colors",
                    neonGlow ? "bg-[#ff2d78]" : "bg-[#302840]"
                  )}
                  role="switch"
                  aria-checked={neonGlow}
                >
                  <div
                    className={cn(
                      "w-4 h-4 bg-white rounded-full shadow-lg transition-transform",
                      neonGlow ? "translate-x-6" : "translate-x-0"
                    )}
                  />
                </button>
              </div>

              {/* Grid Texture Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#e8e0f0]">Textura de Grade</p>
                  <p className="text-[10px] text-[#5a5068] uppercase font-label">
                    Sobreposição Estática
                  </p>
                </div>
                <button
                  onClick={() => setGridTexture(!gridTexture)}
                  className={cn(
                    "w-12 h-6 rounded-full relative flex items-center px-1 transition-colors",
                    gridTexture ? "bg-[#ff2d78]" : "bg-[#302840]"
                  )}
                  role="switch"
                  aria-checked={gridTexture}
                >
                  <div
                    className={cn(
                      "w-4 h-4 bg-white rounded-full shadow-lg transition-transform",
                      gridTexture ? "translate-x-6" : "translate-x-0"
                    )}
                  />
                </button>
              </div>

              <hr className="border-[#302840]/30" />

              {/* Accent color picker */}
              <div className="p-4 bg-[#0a0a12] rounded-lg border border-[#ff2d78]/20">
                <p className="text-[10px] font-label text-[#ff2d78] uppercase mb-3">
                  Tema Neural
                </p>
                <div className="flex gap-3">
                  {accentColors.map((c) => (
                    <button
                      key={c.color}
                      onClick={() => setAccentColor(c.color)}
                      className={cn(
                        "w-7 h-7 rounded-full transition-all",
                        accentColor === c.color
                          ? "ring-2 ring-white ring-offset-2 ring-offset-[#0a0a12]"
                          : "hover:scale-110"
                      )}
                      style={{
                        backgroundColor: c.color,
                        boxShadow:
                          accentColor === c.color ? `0 0 12px ${c.color}` : undefined,
                      }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={saving}
            className={cn(
              "w-full py-4 font-headline font-extrabold uppercase tracking-[0.2em] rounded-xl active:scale-[0.98] transition-all text-sm flex items-center justify-center gap-2",
              saved
                ? "bg-[#00ffcc] text-[#0a0a12] shadow-[0_0_24px_rgba(0,255,204,0.6)]"
                : "bg-[#ff2d78] text-[#1a0010] hover:shadow-[0_0_24px_rgba(255,45,120,0.6)]",
              saving && "opacity-70"
            )}
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Salvando…
              </>
            ) : saved ? (
              <>
                <Check className="w-4 h-4" />
                Alterações Salvas!
              </>
            ) : (
              "Confirmar Alterações"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
