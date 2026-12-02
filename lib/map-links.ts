export type MapListing = {
  place_id: string | null;
  embed_url: string | null;
  listing_kind: "attorney" | "office";
  checked_at: string;
};
export function mapLink(query: string, id?: string | null) {
  const params = new URLSearchParams({ api: "1", query });
  if (id) params.set("query_place_id", id);
  return "https://www.google.com/maps/search/?" + params.toString();
}
export function readEmbed(raw: string) {
  const source = raw.trim().match(/<iframe\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/i)?.[1] ?? raw.trim();
  if (source.length > 10000) return null;
  try {
    const u = new URL(source.replaceAll("&amp;", "&"));
    if (u.origin === "https://www.google.com" && u.pathname === "/maps/embed" && u.searchParams.get("pb")?.startsWith("!")) {
      return "https://www.google.com/maps/embed?pb=" + u.search.slice(1).split("&").find(x => x.startsWith("pb="))!.slice(3);
    }
  } catch {}
  return null;
}
export const validPlaceId = (id: string) => /^[A-Za-z0-9_-]{10,255}$/.test(id);
export function placeIdFromInput(raw: string) {
  const value = raw.trim();
  if (/^ChI[A-Za-z0-9_-]{10,}$/.test(value)) return value;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || !["google.com","www.google.com","maps.google.com","search.google.com"].includes(u.hostname)) return null;
    const id = u.searchParams.get("query_place_id") || u.searchParams.get("placeid") || u.searchParams.get("place_id") || u.searchParams.get("q")?.match(/^place_id:(.+)$/)?.[1];
    if (id && validPlaceId(id)) return id;
  } catch {}
  return null;
}
