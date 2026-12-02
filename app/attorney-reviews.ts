"use server";
import { publicDb, connected } from "@/lib/data";
import { getPlace, matchOffice } from "@/lib/google-places";
export async function loadReviews(slug: string) {
  if (
    !connected ||
    !process.env.GOOGLE_PLACES_API_KEY ||
    !/^[a-z0-9-]{1,150}$/.test(slug)
  )
    return null;
  const db = publicDb();
  const { data, error } = await db
    .from("attorney_maps")
    .select("place_id,listing_kind")
    .eq("attorney_slug", slug)
    .maybeSingle();
  if (error) return null;
  try {
    if (data?.place_id) return await getPlace(data.place_id, true);
    if (data?.listing_kind === "attorney") return null;
    const { data: row } = await db
      .from("attorneys")
      .select("profile")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    if (!row) return null;
    const id = await matchOffice(row.profile);
    return id ? await getPlace(id, true) : null;
  } catch {
    return null;
  }
}
