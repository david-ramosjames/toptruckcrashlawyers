import { inventory } from "@/lib/routes";
import { absolute } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function GET() {
  const g = await inventory();
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      Object.keys(g)
        .filter((k) => g[k].length)
        .map(
          (k) =>
            "<sitemap><loc>" +
            absolute("/sitemaps/" + k + "/") +
            "</loc></sitemap>",
        )
        .join("") +
      "</sitemapindex>",
    { headers: { "Content-Type": "application/xml" } },
  );
}
