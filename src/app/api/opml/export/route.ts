import { NextResponse } from "next/server";
import { getServerUser } from "@/lib/auth-server";
import { db } from "@/lib/db";
import { generateOpml } from "@/lib/feed/opml";

export async function GET() {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db`
    SELECT s.title, s.feed_url, s.site_url,
      COALESCE(json_agg(json_build_object('id', f.id, 'name', f.name))
        FILTER (WHERE f.id IS NOT NULL), '[]') AS folders
    FROM sources s
    LEFT JOIN folder_sources fs ON fs.source_id = s.id
    LEFT JOIN folders f ON f.id = fs.folder_id
    WHERE s.user_id = ${user.id}::uuid
    GROUP BY s.id ORDER BY s.title ASC
  `;

  const opmlXml = generateOpml(rows as unknown as Parameters<typeof generateOpml>[0]);

  return new NextResponse(opmlXml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="pulsereader-subscriptions.opml"`,
    },
  });
}
