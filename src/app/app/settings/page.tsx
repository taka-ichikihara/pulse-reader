"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Download, Globe, Settings, Upload, User } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import type { Lang } from "@/lib/i18n";
import { cn, basePath } from "@/lib/utils";
import { useSession } from "@/lib/auth-client";

export default function SettingsPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const { data: session } = useSession();
  const sessionUser = session?.user ?? null;
  const profile = sessionUser
    ? {
        name: sessionUser.name ?? "",
        email: sessionUser.email ?? "",
        avatar: (sessionUser as { image?: string }).image ?? "",
      }
    : null;
  const [importResult, setImportResult] = useState<{
    imported: number;
    duplicates: number;
    errors: number;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const { t, lang, setLang } = useLanguage();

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
      setImportError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function handleExport() {
    window.open("/api/opml/export", "_blank");
  }

  const languages: { value: Lang; label: string }[] = [
    { value: "en", label: t("settings_language_en") },
    { value: "pt-BR", label: t("settings_language_pt") },
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <Settings className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-semibold">{t("settings_title")}</h1>
      </div>

      <div className="space-y-6 max-w-lg">
        {/* Perfil */}
        {profile && (
          <section className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
              {profile.avatar ? (
                <Image
                  src={profile.avatar}
                  alt={profile.name || profile.email}
                  width={48}
                  height={48}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-6 h-6 text-primary" />
              )}
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Bem-vindo de volta</p>
              {profile.name && (
                <p className="font-semibold text-base leading-tight">{profile.name}</p>
              )}
              <p className="text-sm text-muted-foreground">{profile.email}</p>
            </div>
          </section>
        )}

        {/* Language */}
        <section className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-1">
            <Globe className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-base font-semibold">{t("settings_language_title")}</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            {t("settings_language_desc")}
          </p>

          <div className="flex gap-2">
            {languages.map((l) => (
              <button
                key={l.value}
                onClick={() => setLang(l.value)}
                className={cn(
                  "px-4 py-2 rounded-lg text-sm font-medium border transition-colors",
                  lang === l.value
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border hover:bg-muted text-foreground"
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </section>

        {/* OPML Import */}
        <section className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-base font-semibold mb-1">{t("settings_import_title")}</h2>
          <p className="text-sm text-muted-foreground mb-4">
            {t("settings_import_desc")}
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
            className="flex items-center gap-2 px-4 py-2 rounded-md border border-border text-sm hover:bg-muted disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            {importing ? t("settings_importing") : t("settings_import_btn")}
          </button>

          {importResult && (
            <div className="mt-3 p-3 rounded-md bg-green-500/10 text-green-700 dark:text-green-400 text-sm">
              {t("settings_import_done")} {importResult.imported} {t("settings_import_imported")},{" "}
              {importResult.duplicates} {t("settings_import_duplicates")},{" "}
              {importResult.errors} {t("settings_import_errors")}.
            </div>
          )}

          {importError && (
            <p className="mt-3 text-sm text-destructive">{importError}</p>
          )}
        </section>

        {/* OPML Export */}
        <section className="bg-card border border-border rounded-xl p-5">
          <h2 className="text-base font-semibold mb-1">{t("settings_export_title")}</h2>
          <p className="text-sm text-muted-foreground mb-4">
            {t("settings_export_desc")}
          </p>

          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 rounded-md border border-border text-sm hover:bg-muted"
          >
            <Download className="w-4 h-4" />
            {t("settings_export_btn")}
          </button>
        </section>
      </div>
    </div>
  );
}
