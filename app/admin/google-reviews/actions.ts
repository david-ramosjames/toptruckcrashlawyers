"use server";
import { authorizedDb } from "@/lib/editor";
import { loadReviews } from "@/app/attorney-reviews";
import { findPlaces, getPlace, type GooglePlace } from "@/lib/google-places";
import {
  placeIdFromInput,
  readEmbed,
  validPlaceId,
  type MapListing,
} from "@/lib/map-links";
async function editor() {
  const db = await authorizedDb();
  if (!db) throw Error("Sign in as an editor to manage listings.");
  return db;
}
export async function lookupOffice(
  slug: string,
  input: string,
): Promise<GooglePlace[]> {
  const db = await editor();
  const { data } = await db
    .from("attorneys")
    .select("profile")
    .eq("slug", slug)
    .eq("published", true)
    .single();
  if (!data) throw Error("Profile unavailable.");
  let value = input.trim();
  if (/^https:\/\/maps\.app\.goo\.gl\/[A-Za-z0-9_-]+(?:[?#].*)?$/.test(value)) {
    const redirection = await fetch(value, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    value = redirection.headers.get("location") || "";
  }
  const id = placeIdFromInput(value);
  if (id) return [await getPlace(id)];
  let query = value;
  if (/^https?:\/\//i.test(value)) {
    const url = new URL(value);
    const official = [
      "www.google.com",
      "maps.google.com",
      "google.com",
    ].includes(url.hostname);
    const name =
      official &&
      (url.searchParams.get("query") ||
        url.searchParams.get("q") ||
        decodeURIComponent(
          url.pathname.match(/\/maps\/place\/([^/]+)/)?.[1] || "",
        ).replaceAll("+", " "));
    query = [
      name || data.profile.firm,
      data.profile.city,
      data.profile.stateCode,
    ].join(", ");
  }
  return findPlaces(
    (
      query ||
      [data.profile.firm, data.profile.city, data.profile.stateCode].join(", ")
    ).slice(0, 250),
  );
}
type Saved = { listing: MapListing; place: GooglePlace | null };
export async function connectOffice(
  slug: string,
  id: string | null,
  embed: string | null,
  kind: MapListing["listing_kind"],
): Promise<Saved> {
  const db = await editor();
  if (
    !/^[a-z0-9-]{1,150}$/.test(slug) ||
    (kind !== "attorney" && kind !== "office")
  )
    throw Error("Invalid listing.");
  const embed_url = embed && readEmbed(embed);
  if ((id && !validPlaceId(id)) || (!embed_url && !id))
    throw Error("Choose a listing or paste a Google Maps embed.");
  const { data: attorney } = await db
    .from("attorneys")
    .select("slug")
    .eq("slug", slug)
    .eq("published", true)
    .single();
  if (!attorney) throw Error("Profile unavailable.");
  const place = id ? await getPlace(id, true) : null;
  const listing: MapListing = {
    place_id: id,
    embed_url: embed_url || null,
    listing_kind: kind,
    checked_at: new Date().toISOString(),
  };
  const { error } = await db
    .from("attorney_maps")
    .upsert({ attorney_slug: slug, ...listing });
  if (error) throw Error("Listing could not be saved.");
  return { listing, place };
}
export async function refreshOffice(slug: string): Promise<Saved> {
  const db = await editor();
  const { data } = await db
    .from("attorney_maps")
    .select("place_id,embed_url,listing_kind,checked_at")
    .eq("attorney_slug", slug)
    .single();
  if (!data) throw Error("Connect a Maps listing first.");
  const listing = data as MapListing;
  let place: GooglePlace | null = null;
  if (process.env.GOOGLE_PLACES_API_KEY) {
    if (listing.place_id) place = await getPlace(listing.place_id, true);
    else if (listing.listing_kind === "office") place = await loadReviews(slug);
  }
  if (!place && !listing.embed_url)
    throw Error(
      "A Google Places connection is required to refresh these reviews.",
    );
  const checked_at = new Date().toISOString();
  const { data: saved, error } = await db
    .from("attorney_maps")
    .update({ checked_at })
    .eq("attorney_slug", slug)
    .eq("checked_at", listing.checked_at)
    .select("attorney_slug")
    .maybeSingle();
  if (error || !saved)
    throw Error("The listing changed. Reload and try again.");
  return { listing: { ...listing, checked_at }, place };
}
export async function disconnectOffice(slug: string) {
  const db = await editor();
  const { error } = await db
    .from("attorney_maps")
    .delete()
    .eq("attorney_slug", slug);
  if (error) throw Error("Listing could not be removed.");
}
export async function savePortrait(
  slug: string,
  image: string,
  source: string,
) {
  const db = await editor();
  for (const input of [image, source]) {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.username || url.password)
      throw Error("Enter a public HTTPS URL.");
  }
  const { error } = await db.rpc("set_attorney_portrait", {
    p_slug: slug,
    p_image: image.trim(),
    p_source: source.trim(),
  });
  if (error) throw Error("Portrait could not be saved.");
}
