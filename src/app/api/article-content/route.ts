import { NextRequest, NextResponse } from "next/server";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";

/** Extrai a URL da primeira <img> com src válido de um HTML */
function extractFirstImage(html: string): string | null {
  const lazy = html.match(/<img[^>]+data-lazy-src=["']([^"']+)["']/i)
    ?? html.match(/<img[^>]+data-src=["']([^"']+)["']/i);
  if (lazy?.[1] && !lazy[1].startsWith("data:")) return lazy[1];
  const src = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (src?.[1] && !src[1].startsWith("data:")) return src[1];
  return null;
}

function decodeHtmlEntitiesInUrl(url: string): string {
  return url
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"');
}

/** Extrai o YouTube ID de uma URL embed ou watch */
function extractYouTubeId(src: string): string | null {
  const m = src.match(/(?:youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/);
  return m?.[1] ?? null;
}

/**
 * Antes do Readability: salva iframes de vídeo, <video>, tweets e <blockquote> de X
 * em um mapa e substitui por placeholders que o Readability preserva.
 */
function extractEmbeds(html: string, baseUrl: string): { html: string; embeds: Map<string, string> } {
  const embeds = new Map<string, string>();
  let counter = 0;

  const placeholder = (id: string) => `<p>PULSE_EMBED_${id}_END</p>`;

  const save = (original: string, rendered: string): string => {
    const id = String(counter++);
    embeds.set(id, rendered);
    return placeholder(id);
  };

  // 1. Iframes de YouTube/Vimeo/video (ignora GTM, ads, analytics)
  let processed = html.replace(/<iframe([^>]*)>([\s\S]*?)<\/iframe>/gi, (match, attrs: string) => {
    // Extrai src real (src, data-src, data-src-cmplz, data-lazy-src)
    const srcMatch = attrs.match(/\bsrc=["']([^"']+)["']/i)
      ?? attrs.match(/\bdata-src(?:-cmplz)?=["']([^"']+)["']/i)
      ?? attrs.match(/\bdata-lazy-src=["']([^"']+)["']/i);
    const src = srcMatch?.[1];
    if (!src || src === "about:blank") return "";

    // Filtra iframes que não são conteúdo (GTM, ads, etc.)
    if (/googletagmanager|doubleclick|googlesyndication|adsbygoogle/i.test(src)) return "";

    const ytId = extractYouTubeId(src);
    if (ytId) {
      const rendered = `<div class="pulse-video-embed"><iframe src="https://www.youtube.com/embed/${ytId}" title="YouTube video" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
      return save(match, rendered);
    }

    if (/vimeo\.com\/video\//i.test(src)) {
      const rendered = `<div class="pulse-video-embed"><iframe src="${src}" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
      return save(match, rendered);
    }

    // Outros iframes de vídeo genérico
    if (/\.mp4|video|player\./i.test(src)) {
      const rendered = `<div class="pulse-video-embed"><iframe src="${src}" frameborder="0" allowfullscreen loading="lazy"></iframe></div>`;
      return save(match, rendered);
    }

    return ""; // descarta outros iframes
  });

  // 2. Tags <video>
  processed = processed.replace(/<video([^>]*)>([\s\S]*?)<\/video>/gi, (match, attrs: string) => {
    const srcAttr = attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    const sourceMatch = match.match(/<source[^>]+src=["']([^"']+)["']/i)?.[1];
    const src = srcAttr ?? sourceMatch;
    if (!src) return match;
    try { new URL(src, baseUrl); } catch { return match; }
    const absoluteSrc = new URL(src, baseUrl).href;
    const rendered = `<div class="pulse-video-embed"><video controls preload="metadata" style="width:100%;border-radius:8px"><source src="${absoluteSrc}"><p>Seu navegador não suporta vídeo HTML5.</p></video></div>`;
    return save(match, rendered);
  });

  // 3. Twitter/X blockquotes
  processed = processed.replace(/<blockquote[^>]+class=["'][^"']*twitter-tweet[^"']*["'][^>]*>([\s\S]*?)<\/blockquote>/gi, (match) => {
    // Extrai texto do tweet e link
    const textMatch = match.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const linkMatch = match.match(/href=["']https?:\/\/(?:twitter|x)\.com\/([^/]+)\/status\/(\d+)[^"']*["']/i);
    const tweetText = textMatch?.[1]?.replace(/<[^>]+>/g, "") ?? "";
    const tweetUrl = linkMatch ? `https://x.com/${linkMatch[1]}/status/${linkMatch[2]}` : null;
    const author = linkMatch?.[1] ?? "tweet";
    const rendered = `<div class="pulse-tweet-embed"><p class="pulse-tweet-text">${tweetText}</p>${tweetUrl ? `<a class="pulse-tweet-link" href="${tweetUrl}" target="_blank" rel="noopener noreferrer">@${author} no X →</a>` : ""}</div>`;
    return save(match, rendered);
  });

  return { html: processed, embeds };
}

/** Reinsere os embeds nos placeholders após o Readability */
function restoreEmbeds(html: string, embeds: Map<string, string>): string {
  if (embeds.size === 0) return html;
  return html.replace(/(?:<p>)?PULSE_EMBED_(\d+)_END(?:<\/p>)?/g, (_, id) => {
    return embeds.get(id) ?? "";
  });
}

function proxyAllImages(html: string, baseUrl: string): string {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const origin = new URL(baseUrl).origin;

  return html.replace(/<img([^>]*?)>/gi, (_, attrs: string) => {
    let processed = attrs;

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
            return `${prefix}${rawSrc}${suffix}`;
          }
          const proxied = `${basePath}/api/image-proxy?url=${encodeURIComponent(absoluteUrl)}`;
          return `${prefix}${proxied}${suffix}`;
        }
      );

    if (/data-lazy-src=/i.test(processed)) processed = replaceAttr(processed, "data-lazy-src");
    if (/data-src=/i.test(processed)) processed = replaceAttr(processed, "data-src");
    if (/src=/i.test(processed)) processed = replaceAttr(processed, "src");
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

    const rawHtml = await res.text();

    // Extrai embeds ANTES do Readability (que os removeria)
    const { html: htmlWithPlaceholders, embeds } = extractEmbeds(rawHtml, url);

    const dom = new JSDOM(htmlWithPlaceholders, { url });
    const article = new Readability(dom.window.document).parse();

    if (!article?.content) {
      return NextResponse.json({ error: "Could not extract content" }, { status: 422 });
    }

    // Restaura embeds → proxy imagens
    const withEmbeds = restoreEmbeds(article.content, embeds);
    const proxiedContent = proxyAllImages(withEmbeds, url);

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
