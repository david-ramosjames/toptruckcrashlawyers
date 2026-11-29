import { inventory } from "@/lib/routes";
import { absolute } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ group: string }> },
) {
  const g = await inventory();
  const { group } = await params;
  if (!Object.hasOwn(g, group)) return new Response(null, { status: 404 });
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      g[group]
        .map((p) => "<url><loc>" + absolute(p) + "</loc></url>")
        .join("") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml" } },
  );
}
