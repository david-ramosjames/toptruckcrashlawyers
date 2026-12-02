"use server";
import { publicDb, connected } from "@/lib/data";
import { getPlace } from "@/lib/google-places";
export async function loadReviews(slug: string) {
  if (
    !connected ||
    !process.env.GOOGLE_PLACES_API_KEY ||
    !/^[a-z0-9-]{1,150}$/.test(slug)
  )
    return null;
  const { data } = await publicDb()
    .from("attorney_maps")
    .select("place_id")
    .eq("attorney_slug", slug)
    .maybeSingle();
  if (!data?.place_id) return null;
  try {
    return await getPlace(data.place_id, true);
  } catch {
    return null;
  }
}
