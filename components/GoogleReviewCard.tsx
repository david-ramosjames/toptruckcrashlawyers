import type { GooglePlace } from "@/lib/google-places";
export function GoogleAttribution({ place }: { place: GooglePlace }) {
  return (
    <small className="map-credit">
      <img
        src="/images/google-maps-attribution.svg"
        height="18"
        alt="Google Maps"
      />
      {place.attributions?.map(
        (a) =>
          a.provider && (
            <span key={a.provider}>
              {" "}
              ·{" "}
              {a.providerUri ? (
                <a href={a.providerUri}>{a.provider}</a>
              ) : (
                a.provider
              )}
            </span>
          ),
      )}
    </small>
  );
}
export default function GoogleReviewCard({ place }: { place: GooglePlace }) {
  return (
    <div className="google-review-card">
      <h3>{place.displayName?.text}</h3>
      <p>{place.formattedAddress}</p>
      {typeof place.rating === "number" && (
        <p className="map-rating">
          <strong>{place.rating.toFixed(1)} / 5</strong> ·{" "}
          {place.userRatingCount?.toLocaleString("en-US")} Google reviews
        </p>
      )}
      {place.reviews?.length ? (
        <>
          <small>Reviews selected by Google for relevance</small>
          <ul className="map-reviews">
            {place.reviews.map((review) => (
              <li key={review.name}>
                {review.authorAttribution?.photoUri && (
                  <img
                    className="review-author"
                    width="32"
                    height="32"
                    alt=""
                    src={review.authorAttribution.photoUri}
                    loading="lazy"
                  />
                )}
                <strong>
                  {review.authorAttribution?.uri ? (
                    <a href={review.authorAttribution.uri}>
                      {review.authorAttribution.displayName}
                    </a>
                  ) : (
                    review.authorAttribution?.displayName
                  )}
                </strong>
                <small>
                  {review.rating} / 5 · {review.relativePublishTimeDescription}
                </small>
                {review.text?.text && <p>{review.text.text}</p>}
                {review.googleMapsUri && (
                  <a href={review.googleMapsUri}>Review on Google Maps</a>
                )}
                {review.flagContentUri && (
                  <>
                    {" "}
                    · <a href={review.flagContentUri}>Report review</a>
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Google returned no written reviews for this listing.</p>
      )}
      {place.googleMapsLinks?.reviewsUri ? (
        <p>
          <a href={place.googleMapsLinks.reviewsUri}>
            Read all reviews on Google Maps
          </a>
        </p>
      ) : (
        place.googleMapsUri && (
          <p>
            <a href={place.googleMapsUri}>Open listing on Google Maps</a>
          </p>
        )
      )}
      <GoogleAttribution place={place} />
    </div>
  );
}
