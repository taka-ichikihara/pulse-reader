import { NextRequest, NextResponse } from "next/server";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";

/** Extrai a URL da primeira <img> com src válido de um HTML */
function extractFirstImage(html: string): string | null {
  // Tenta data-lazy-src ou data-src (WordPress/Ghost) antes de src
  const lazy = html.match(/<img[^>]+data-lazy-src=["']([^"']+)["']/i)
    ?? html.match(/<img[^>]+data-src=["']([^"']+)["']/i);
  if (lazy?.[1] && !lazy[1].startsWith("data:")) return lazy[1];

  const src = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (src?.[1] && !src[1].startsWith("data:")) return src[1];
  return null;
}

/** Decodifica entidades HTML numéricas e nomeadas comuns na URL */
function decodeHtmlEntitiesInUrl(url: string): string {
  return url
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"');
}

/**
 * Substitui todos os src de <img> no HTML pelo proxy local.
 * Também trata data-lazy-src e data-src (lazy-load do WordPress/Ghost).
 * Resolve URLs relativas usando a URL base do artigo.
 */
function proxyAllImages(html: string, baseUrl: string): string {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const origin = new URL(baseUrl).origin;

  return html.replace(/<img([^>]*?)>/gi, (fullTag, attrs: string) => {
    let processed = attrs;

    // Função auxiliar: dado um atributo (src, data-src, etc.), substitui pelo proxy
    const replaceAttr = (tag: string, attr: string): string =>
      tag.replace(
        new RegExp(`(${attr}=["'])([^"']+)(["'])`, "i"),
        (_, prefix, rawSrc, suffix) => {
          if (rawSrc.startsWith("data:")) return `${prefix}${rawSrc}${suffix}`;
          const cleanSrc = decodeHtmlEntitiesInUrl(rawSrc.trim());
          let absoluteUrl: string;
          try {
            absoluteUrl = new URL(cleanSrc, origin).href;
          } catch {
            return `${prefix}${rawSrc}${suffix}`; // URL inválida — mantém original
          }
          const proxied = `${basePath}/api/image-proxy?url=${encodeURIComponent(absoluteUrl)}`;
          return `${prefix}${proxied}${suffix}`;
        }
      );

    // Processa na ordem: data-lazy-src → data-src → src
    if (/data-lazy-src=/i.test(processed)) {
      processed = replaceAttr(processed, "data-lazy-src");
    }
    if (/data-src=/i.test(processed)) {
      processed = replaceAttr(processed, "data-src");
    }
    if (/src=/i.test(processed)) {
      processed = replaceAttr(processed, "src");
    }

    // Remove srcset (contém múltiplas URLs — por simplicidade, deixamos só o src proxied)
    processed = processed.replace(/\s*srcset=["'][^"']*["']/gi, "");

    return `<img${processed}>`;
  });
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");
  if (!url) return NextResponse.json({ error: "Missing url" }, { status: 400 });

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,*/*",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
      },
      signal: AbortSignal.timeout(12_000),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const html = await res.text();
    const dom = new JSDOM(html, { url });
    const article = new Readability(dom.window.document).parse();

    if (!article?.content) {
      return NextResponse.json({ error: "Could not extract content" }, { status: 422 });
    }

    // Roteia todas as imagens do conteúdo pelo proxy local
    const proxiedContent = proxyAllImages(article.content, url);

    // Imagem principal: Readability expõe lead_image_url, ou extraímos do conteúdo original
    const rawLeadImage: string | null =
      (article as typeof article & { lead_image_url?: string | null }).lead_image_url
      ?? extractFirstImage(article.content);

    const lead_image_url = rawLeadImage ? decodeHtmlEntitiesInUrl(rawLeadImage) : null;

    return NextResponse.json({
      content: proxiedContent,
      title: article.title,
      lead_image_url,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch article" },
      { status: 500 }
    );
  }
}
