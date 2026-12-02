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
  if (!res.ok) throw Error("Google Maps could not return the listing.");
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
export async function findPlaces(query: string) {
  const mask = basics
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
