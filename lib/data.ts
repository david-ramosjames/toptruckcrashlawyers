import "server-only";
import { cache } from "react";
import attorneys from "@/data/attorneys.json";
import portraits from "@/data/attorney-portraits.json";
import articles from "@/data/editorial.json";
import { createClient } from "@supabase/supabase-js";
import type { Attorney, Editorial, Ranking } from "./types";
export const dbUrl =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
export const dbKey =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const connected = Boolean(dbUrl && dbKey);
export function publicDb(token?: string) {
  if (!dbUrl || !dbKey) throw Error("Supabase is not configured");
  return createClient(dbUrl, dbKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(token
      ? { global: { headers: { Authorization: "Bearer " + token } } }
      : {}),
  });
}
export const getAttorneys = cache(async (): Promise<Attorney[]> => {
  const withPortrait = (a: Attorney): Attorney => ({...a, portraitSource: (a.portraitUrl && a.portraitSource) || (portraits as Record<string,string>)[a.slug]});
  if (!connected)
    return (attorneys as Attorney[]).map(withPortrait).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  const db = publicDb();
  const rows: Attorney[] = [];
  for (let i = 0; ; i += 500) {
    const { data, error } = await db
      .from("attorneys")
      .select("profile")
      .eq("published", true)
      .order("slug")
      .range(i, i + 499);
    if (error) throw Error("Directory is temporarily unavailable");
    rows.push(...data.map((r) => withPortrait(r.profile as Attorney)));
    if (data.length < 500) break;
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
});
export const getEditorial = cache(async (): Promise<Editorial> => {
  if (!connected) return articles as Editorial;
  const { data, error } = await publicDb()
    .from("editorial_content")
    .select("kind,document")
    .eq("published", true)
    .order("position")
    .limit(1000);
  if (error) throw Error("Editorial content unavailable");
  const result: Editorial = { guides: [], laws: [], faqs: [], research: [] };
  for (const r of data) {
    if (Object.hasOwn(result, r.kind))
      result[r.kind as keyof Editorial].push(r.document);
  }
  return result;
});
export const getRankings = cache(async (): Promise<Ranking[]> => {
  if (!connected) return [];
  const { data, error } = await publicDb()
    .from("current_rankings")
    .select("*")
    .order("score", { ascending: false });
  if (error) throw Error("Rankings unavailable");
  return data as Ranking[];
});
export const origin = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "http://localhost:3000")
).replace(/\/$/, "");
export const site = "Top Truck Crash Lawyers";
