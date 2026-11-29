import { origin } from "@/lib/data";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/api/"] },
    sitemap: origin + "/sitemap.xml",
  };
}
