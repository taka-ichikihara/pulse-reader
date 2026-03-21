import Parser from "rss-parser";
import { sha1 } from "@/lib/utils";
import type { ParsedFeed, ParsedFeedItem } from "@/types";

// Custom fields for media content (thumbnails, enclosures)
type CustomFeed = {
  title: string;
  link: string;
};

type CustomItem = {
  "media:content": { $: { url: string } };
  "media:thumbnail": { $: { url: string } };
  enclosure: { url: string; type: string };
  "content:encoded": string;
};

const parser = new Parser<CustomFeed, CustomItem>({
  customFields: {
    feed: ["title", "link"],
    item: [
      ["media:content", "media:content"],
      ["media:thumbnail", "media:thumbnail"],
      ["enclosure", "enclosure"],
      ["content:encoded", "content:encoded"],
    ],
  },
  timeout: 15_000,
  headers: {
    "User-Agent": "Mozilla/5.0 (compatible; Feedfetcher-Google/1.0; +https://google.com/feedfetcher.html)",
    Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*",
    "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
    "Cache-Control": "no-cache",
    Pragma: "no-cache",
  },
});

function extractImageUrl(item: Parser.Item & CustomItem): string | null {
  // Priority: media:thumbnail > media:content > enclosure (image/*) > og:image in content
  if (item["media:thumbnail"]?.$.url) return item["media:thumbnail"].$.url;
  if (item["media:content"]?.$.url) return item["media:content"].$.url;
  if (item.enclosure?.url && item.enclosure.type?.startsWith("image/")) {
    return item.enclosure.url;
  }

  // Try to extract first <img> from content:encoded or content
  const html = item["content:encoded"] ?? item.content ?? "";
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match?.[1]) return match[1];

  return null;
}

function extractSummary(item: Parser.Item & CustomItem): string | null {
  // Prefer contentSnippet (plain text) > strip HTML from content:encoded
  if (item.contentSnippet?.trim()) {
    return item.contentSnippet.trim().slice(0, 1000);
  }
  const html = item["content:encoded"] ?? item.content ?? "";
  if (html) {
    const stripped = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    return stripped.slice(0, 1000) || null;
  }
  return null;
}

function buildGuid(item: Parser.Item, feedUrl: string): string {
  // guid can be a string OR an object { _: "value", $: { isPermaLink: "false" } }
  const raw = item.guid as unknown;
  let guidStr: string | null = null;

  if (typeof raw === "string") {
    guidStr = raw.trim() || null;
  } else if (raw && typeof raw === "object") {
    const obj = raw as { _?: string };
    guidStr = obj._?.trim() || null;
  }

  if (guidStr) return guidStr;
  if (item.link?.trim()) return item.link.trim();
  return sha1(`${feedUrl}::${item.title ?? ""}::${item.isoDate ?? ""}`);
}

/**
 * Tenta descobrir a URL do feed RSS/Atom a partir de uma URL de página web.
 * 1. Busca <link type="application/rss+xml|atom+xml"> no HTML
 * 2. Tenta caminhos comuns (/feed, /feed/, /rss, /rss.xml, /atom.xml)
 */
export async function discoverFeedUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; Feedfetcher-Google/1.0; +https://google.com/feedfetcher.html)",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache",
      },
      signal: AbortSignal.timeout(10_000),
    });
    const html = await res.text();

    // Encontra todas as tags <link> com type RSS/Atom (suporta atributos com ou sem aspas)
    const linkTags = html.match(/<link[^>]+type=["']?application\/(rss|atom)\+xml["']?[^>]*>/gi);
    if (linkTags) {
      for (const tag of linkTags) {
        // href com aspas ou sem aspas
        const hrefMatch = tag.match(/href=["']([^"'\s>]+)["']/i) ?? tag.match(/href=([^\s>]+)/i);
        if (hrefMatch?.[1]) {
          return new URL(hrefMatch[1], url).toString();
        }
      }
    }

    // Fallback: tenta caminhos de feed comuns
    const commonPaths = [
      "/feed", "/feed/", "/rss", "/rss.xml", "/atom.xml", "/feed.xml",
      "/index.xml", "/rss/", "/feeds/posts/default", "/?feed=rss2",
    ];
    for (const path of commonPaths) {
      try {
        const candidateUrl = new URL(path, url).toString();
        const probe = await fetch(candidateUrl, {
          method: "HEAD",
          headers: { "User-Agent": "PulseReader/1.0 RSS Bot" },
          signal: AbortSignal.timeout(5_000),
        });
        if (probe.ok) {
          const ct = probe.headers.get("content-type") ?? "";
          if (ct.includes("xml") || ct.includes("rss") || ct.includes("atom")) {
            return candidateUrl;
          }
        }
      } catch {
        // continua para o próximo
      }
    }
  } catch {
    // ignore
  }
  return null;
}

/** Remove tags perigosos mas preserva HTML de conteúdo (imagens, parágrafos, headings) */
function sanitizeHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*["'][^"']*["']/gi, "")
    .replace(/\son\w+\s*=\s*[^\s>]*/gi, "")
    .replace(/javascript:/gi, "");
}

/** Tenta corrigir XML malformado antes de parsear */
function sanitizeXml(xml: string): string {
  // Fix unquoted attribute values: attr=value → attr="value"
  return xml.replace(/=([^\s"'>/][^\s>]*)/g, '="$1"');
}

export async function parseFeed(feedUrl: string): Promise<ParsedFeed> {
  let feed: Awaited<ReturnType<typeof parser.parseURL>>;

  try {
    feed = await parser.parseURL(feedUrl);
  } catch {
    // Fallback: fetch raw + sanitize XML then parse as string
    let raw: string;
    try {
      const res = await fetch(feedUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; Feedfetcher-Google/1.0; +https://google.com/feedfetcher.html)",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
        },
        signal: AbortSignal.timeout(15_000),
      });
      raw = await res.text();
    } catch (fetchErr) {
      const message = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
      throw new Error(`Failed to fetch/parse feed at ${feedUrl}: ${message}`);
    }
    try {
      feed = await parser.parseString(sanitizeXml(raw));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to fetch/parse feed at ${feedUrl}: ${message}`);
    }
  }

  const items: ParsedFeedItem[] = (feed.items ?? []).map((item) => {
    const customItem = item as Parser.Item & CustomItem;
    const rawHtml = customItem["content:encoded"] ?? item.content ?? null;
    return {
      guid: buildGuid(item, feedUrl),
      title: item.title?.trim() ?? "Untitled",
      url: item.link?.trim() ?? feedUrl,
      author: item.creator?.trim() ?? (item as Parser.Item & { author?: string }).author?.trim() ?? null,
      published_at: item.pubDate || item.isoDate
        ? new Date(item.pubDate ?? item.isoDate!)
        : null,
      summary: extractSummary(customItem),
      content_html: rawHtml ? sanitizeHtml(rawHtml) : null,
      image_url: extractImageUrl(customItem),
    };
  });

  return {
    title: feed.title?.trim() ?? null,
    site_url: feed.link?.trim() ?? null,
    items,
  };
}
