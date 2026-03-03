import { XMLParser, XMLBuilder } from "fast-xml-parser";
import type { OpmlOutline } from "@/types";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  allowBooleanAttributes: true,
  parseAttributeValue: false,
});

/** Parse OPML XML string → list of outlines (feeds) with optional folder */
export function parseOpml(xml: string): OpmlOutline[] {
  let parsed: Record<string, unknown>;
  try {
    parsed = xmlParser.parse(xml) as Record<string, unknown>;
  } catch (err) {
    throw new Error(`Invalid OPML XML: ${err instanceof Error ? err.message : String(err)}`);
  }

  const opml = parsed["opml"] as Record<string, unknown> | undefined;
  if (!opml) throw new Error("Not a valid OPML file (missing <opml> root)");

  const body = opml["body"] as Record<string, unknown> | undefined;
  if (!body) throw new Error("OPML missing <body>");

  const outlines = body["outline"];
  const result: OpmlOutline[] = [];

  function processOutline(outline: unknown, folder?: string) {
    if (!outline || typeof outline !== "object") return;

    // Could be array or single object
    const items = Array.isArray(outline) ? outline : [outline];

    for (const item of items) {
      if (typeof item !== "object" || !item) continue;

      const attrs = item as Record<string, string>;
      const xmlUrl = attrs["@_xmlUrl"];

      if (xmlUrl) {
        // It's a feed outline
        result.push({
          title: attrs["@_title"] ?? attrs["@_text"] ?? xmlUrl,
          xmlUrl,
          htmlUrl: attrs["@_htmlUrl"],
          folder,
        });
      } else {
        // It's a folder outline — recurse
        const folderName = attrs["@_title"] ?? attrs["@_text"];
        const children = attrs["outline" as keyof typeof attrs] as unknown;
        if (children) processOutline(children, folderName);
      }
    }
  }

  processOutline(outlines);
  return result;
}

/** Generate OPML XML from a list of sources grouped by folder */
export function generateOpml(
  sources: {
    title: string | null;
    feed_url: string;
    site_url: string | null;
    folders: { name: string }[];
  }[]
): string {
  // Group by folder name (or "Uncategorized")
  const grouped: Record<string, typeof sources> = {};

  for (const source of sources) {
    const folderName =
      source.folders.length > 0 ? source.folders[0].name : "Uncategorized";
    if (!grouped[folderName]) grouped[folderName] = [];
    grouped[folderName].push(source);
  }

  const folderOutlines = Object.entries(grouped).map(([folderName, folderSources]) => ({
    "@_text": folderName,
    "@_title": folderName,
    outline: folderSources.map((s) => ({
      "@_type": "rss",
      "@_text": s.title ?? s.feed_url,
      "@_title": s.title ?? s.feed_url,
      "@_xmlUrl": s.feed_url,
      ...(s.site_url ? { "@_htmlUrl": s.site_url } : {}),
    })),
  }));

  const opmlObj = {
    "?xml": {
      "@_version": "1.0",
      "@_encoding": "UTF-8",
    },
    opml: {
      "@_version": "2.0",
      head: {
        title: "PulseReader Subscriptions",
        dateCreated: new Date().toUTCString(),
      },
      body: {
        outline: folderOutlines,
      },
    },
  };

  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    format: true,
    indentBy: "  ",
    suppressEmptyNode: true,
  });

  return builder.build(opmlObj) as string;
}
