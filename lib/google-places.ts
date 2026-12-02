import "server-only";
export type Review = {
  name: string;
  rating?: number;
  text?: { text: string };
  relativePublishTimeDescription?: string;
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
  googleMapsUri?: string;
  flagContentUri?: string;
};
export type GooglePlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  addressComponents?: {
    longText: string;
    shortText?: string;
    types: string[];
  }[];
  businessStatus?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsLinks?: { reviewsUri?: string };
  reviews?: Review[];
  attributions?: { provider?: string; providerUri?: string }[];
};
const base = "https://places.googleapis.com/v1/places";
const basics = "id,displayName,formattedAddress,googleMapsUri,attributions";
async function request<T>(
  url: string,
  fields: string,
  body?: object,
): Promise<T> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw Error("Google Places is not connected.");
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(9000),
    headers: {
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": fields,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) {
    const report = await res.json().catch(() => null);
    const reason = report?.error?.details?.find((item: {reason?: string}) => item.reason)?.reason || report?.error?.status;
    console.warn("Google Places request failed", res.status, typeof reason === "string" ? reason : "unknown");
    throw Error("Google Maps could not return the listing.");
  }
  return res.json() as Promise<T>;
}
export function getPlace(id: string, reviews = false) {
  return request<GooglePlace>(
    base + "/" + encodeURIComponent(id),
    basics +
      (reviews
        ? ",rating,userRatingCount,reviews,googleMapsLinks.reviewsUri"
        : ""),
  );
}
export async function findPlaces(query: string, matchOffice = false) {
  const fields =
    basics +
    (matchOffice ? ",addressComponents,websiteUri,businessStatus" : "");
  const mask = fields
    .split(",")
    .map((field) => "places." + field)
    .join(",");
  const result = await request<{ places?: GooglePlace[] }>(
    base + ":searchText",
    mask,
    { textQuery: query, regionCode: "US", pageSize: 5 },
  );
  return result.places || [];
}
export async function matchOffice(profile: {
  website: string | null;
  firm: string;
  city: string;
  stateCode: string;
}) {
  function host(url?: string | null) {
    try {
      return new URL(url || "").hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      return "";
    }
  }
  const domain = host(profile.website);
  if (!domain) return null;
  const normalize = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const brand = normalize(profile.firm)
    .split(" ")
    .filter(
      (w) =>
        w.length > 2 &&
        ![
          "the",
          "law",
          "firm",
          "office",
          "offices",
          "and",
          "llc",
          "pllc",
          "llp",
          "attorney",
          "attorneys",
          "lawyer",
          "lawyers",
          "injury",
          "accident",
          "personal",
          "group",
          "associates",
        ].includes(w),
    );
  const found = await findPlaces(
    [profile.firm, profile.city, profile.stateCode].join(", "),
    true,
  );
  const matches = found.filter((p) => {
    if (
      !p.websiteUri ||
      host(p.websiteUri) !== domain ||
      p.businessStatus !== "OPERATIONAL"
    )
      return false;
    const tags = p.addressComponents || [];
    const local = tags.some(
      (t) =>
        t.types.some((k) =>
          ["locality", "sublocality_level_1", "postal_town"].includes(k),
        ) && normalize(t.longText) === normalize(profile.city),
    );
    const state = tags.some(
      (t) =>
        t.types.includes("administrative_area_level_1") &&
        t.shortText === profile.stateCode,
    );
    const name = normalize(p.displayName?.text || "");
    return (
      local &&
      state &&
      (name === normalize(profile.firm) ||
        brand.some((token) => name.split(" ").includes(token)))
    );
  });
  return matches.length === 1 ? matches[0].id : null;
}
