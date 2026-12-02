"use client";
import { useState, useTransition } from "react";
import { loadReviews } from "@/app/attorney-reviews";
import type { GooglePlace } from "@/lib/google-places";
import { mapLink, mapSearchEmbed, type MapListing } from "@/lib/map-links";
import GoogleReviewCard from "./GoogleReviewCard";
export default function OfficeReviews({
  slug,
  firm,
  name,
  location,
  listing,
  api,
}: {
  slug: string;
  firm: string;
  name: string;
  location: string;
  listing: MapListing | null;
  api: boolean;
}) {
  const [place, setPlace] = useState<GooglePlace | null>(null);
  const [failed, setFailed] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [busy, start] = useTransition();
  const who = listing?.listing_kind === "attorney" ? name : firm;
  const url = mapLink(who + ", " + location, listing?.place_id, listing?.embed_url);
  return (
    <section className="office-reviews" aria-label="Google Maps reviews">
      <h2>
        {listing?.listing_kind === "attorney"
          ? "Attorney reviews"
          : "Law firm reviews"}
      </h2>
      <p>
        {who} · {location}
      </p>
      {listing?.embed_url && !place && (
        <iframe
          className="office-map"
          src={listing.embed_url}
          title={"Google Maps listing for " + who}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      )}
      {!listing?.embed_url && (!api || failed) && (
        <>
          {showSearch ? (
            <iframe
              className="office-map"
              src={mapSearchEmbed(who + ", " + location)}
              title={"Google Maps search for " + who + " in " + location}
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          ) : (
            <button className="secondary" onClick={() => setShowSearch(true)}>
              Find office on map
            </button>
          )}
        </>
      )}
      {api && !place && (
        <button
          className="secondary"
          disabled={busy}
          onClick={() =>
            start(async () => {
              try {
                const result = await loadReviews(slug);
                setPlace(result);
                setFailed(!result);
              } catch {
                setFailed(true);
              }
            })
          }
        >
          {busy ? "Loading reviews…" : "Show Google reviews"}
        </button>
      )}
      {failed && (
        <p role="status">
          A matching review feed is unavailable here. Open Google Maps to check
          the listing.
        </p>
      )}
      {place ? (
        <GoogleReviewCard place={place} />
      ) : (
        <p>
          <a href={url}>
            {listing?.place_id
              ? "Read reviews on Google Maps"
              : listing?.embed_url
              ? "Open this listing on Google Maps"
              : "Find this office on Google Maps"}
          </a>
        </p>
      )}
    </section>
  );
}
