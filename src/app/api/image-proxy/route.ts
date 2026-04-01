import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml", "image/avif"];
// Limite de 50MB para download antes de processar — suficiente para qualquer imagem real
const MAX_DOWNLOAD_SIZE = 50 * 1024 * 1024;

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");
  if (!url) return new NextResponse("Missing url", { status: 400 });

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return new NextResponse("Invalid url", { status: 400 });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return new NextResponse("Unsupported protocol", { status: 400 });
  }

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PulseReader/1.0 image-proxy)",
        Accept: "image/*,*/*;q=0.8",
        Referer: parsed.origin,
      },
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      return new NextResponse("Upstream error", { status: res.status });
    }

    const contentType = res.headers.get("content-type") ?? "";
    const baseType = contentType.split(";")[0].trim().toLowerCase();

    if (!ALLOWED_TYPES.some((t) => baseType.startsWith(t))) {
      return new NextResponse("Not an image", { status: 415 });
    }

    // SVG e GIF animado não passam pelo sharp
    const skipOptimization = baseType.includes("svg") || baseType.includes("gif");
    if (skipOptimization) {
      return new NextResponse(res.body, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    // Baixa a imagem inteira
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > MAX_DOWNLOAD_SIZE) {
      return new NextResponse("Image too large to process", { status: 413 });
    }

    // Otimiza com sharp: resize max 1200px, WebP Q82, remove metadados
    const optimized = await sharp(Buffer.from(buffer))
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    return new NextResponse(new Uint8Array(optimized), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
        "X-Optimized": "sharp",
      },
    });
  } catch {
    return new NextResponse("Failed to fetch image", { status: 502 });
  }
}
