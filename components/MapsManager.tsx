"use client";
import { useState, useTransition } from "react";
import {
  connectOffice,
  disconnectOffice,
  lookupOffice,
  refreshOffice,
} from "@/app/admin/google-reviews/actions";
import {
  mapLink,
  mapSearchEmbed,
  readEmbed,
  type MapListing,
} from "@/lib/map-links";
import type { GooglePlace } from "@/lib/google-places";
import GoogleReviewCard, { GoogleAttribution } from "./GoogleReviewCard";
import PortraitEditor from "./PortraitEditor";
type Attorney = {
  slug: string;
  name: string;
  firm: string;
  city: string;
  state: string;
};
function Editor({
  attorney,
  listing,
  onSave,
  api,
}: {
  attorney: Attorney;
  listing: MapListing | null;
  onSave: (v: MapListing | null) => void;
  api: boolean;
}) {
  const [query, setQuery] = useState(
    [attorney.firm, attorney.city, attorney.state].join(", "),
  );
  const [kind, setKind] = useState<MapListing["listing_kind"]>(
    listing?.listing_kind || "office",
  );
  const [results, setResults] = useState<GooglePlace[]>([]),
    [sample, setSample] = useState<GooglePlace | null>(null);
  const [embed, setEmbed] = useState(""),
    [preview, setPreview] = useState("");
  const [note, setNote] = useState(""),
    [busy, start] = useTransition();
  const slug = attorney.slug;
  function run(action: () => Promise<void>) {
    setNote("");
    start(async () => {
      try {
        await action();
      } catch {
        setNote(
          "The change could not be completed. Check the listing, your editor session and the Google Places connection, then try again.",
        );
      }
    });
  }
  function save(id: string | null, url: string | null) {
    run(async () => {
      const saved = await connectOffice(slug, id, url, kind);
      onSave(saved.listing);
      setSample(saved.place);
      setPreview("");
      setResults([]);
      setEmbed("");
      setNote("Listing connected to the public profile.");
    });
  }
  return (
    <section className="map-manager">
      <h2>{attorney.name}</h2>
      <p>
        {attorney.firm} · {attorney.city}, {attorney.state}
      </p>
      <div className="actions">
        <a href={"/attorneys/" + slug + "/"}>View public profile</a>
        <a
          href={mapLink(
            [attorney.firm, attorney.city, attorney.state].join(", "),
            listing?.place_id,
            listing?.embed_url,
          )}
          target="_blank"
          rel="noreferrer"
        >
          Open Google Maps
        </a>
      </div>
      {listing && (
        <div className="map-connection">
          <h3>
            Connected{" "}
            {listing.listing_kind === "attorney" ? "attorney" : "office"}
          </h3>
          <p>Last refreshed {new Date(listing.checked_at).toLocaleString()}</p>
          <button
            className="btn"
            disabled={busy || (!api && !listing.embed_url)}
            onClick={() =>
              run(async () => {
                const updated = await refreshOffice(slug);
                onSave(updated.listing);
                setSample(updated.place);
                setNote(
                  updated.place
                    ? "Latest Google reviews loaded."
                    : "Google Maps listing reloaded.",
                );
              })
            }
          >
            Refresh Google reviews
          </button>
          {listing.embed_url && (
            <iframe
              key={listing.checked_at}
              className="office-map"
              src={listing.embed_url}
              title="Connected Google Maps listing"
              loading="lazy"
            />
          )}
          <details>
            <summary>Remove this connection</summary>
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await disconnectOffice(slug);
                  onSave(null);
                  setSample(null);
                  setNote("Connection removed.");
                })
              }
            >
              Disconnect listing
            </button>
          </details>
        </div>
      )}
      {sample && <GoogleReviewCard place={sample} />}
      <h3>{listing ? "Change listing" : "Connect a listing"}</h3>
      <label>
        Whose reviews are these?
        <select
          value={kind}
          onChange={(e) =>
            setKind(e.target.value as MapListing["listing_kind"])
          }
        >
          <option value="office">Law firm office</option>
          <option value="attorney">Individual attorney</option>
        </select>
      </label>
      {api && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const rows = await lookupOffice(slug, query);
                setResults(rows);
                setNote(
                  rows.length
                    ? "Choose the matching business and street address."
                    : "No matches. Try a business name and city.",
                );
              });
            }}
          >
            <label>
              Business name and city or Google Maps link
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                maxLength={1000}
              />
            </label>
            <button className="secondary" disabled={busy}>
              Find matching listings
            </button>
          </form>
          {results.map((place) => (
            <div className="map-match" key={place.id}>
              <b>{place.displayName?.text}</b>
              <p>{place.formattedAddress}</p>
              <a href={place.googleMapsUri} target="_blank" rel="noreferrer">
                Check on Google Maps
              </a>{" "}
              <button
                className="secondary"
                disabled={busy}
                onClick={() => save(place.id, null)}
              >
                Use this listing
              </button>
              <GoogleAttribution place={place} />
            </div>
          ))}
        </>
      )}
      {!api && (
        <button
          className="secondary"
          disabled={busy}
          onClick={() => {
            setPreview(
              mapSearchEmbed(
                [
                  kind === "attorney"
                    ? attorney.name + " " + attorney.firm
                    : attorney.firm,
                  attorney.city,
                  attorney.state,
                ].join(", "),
              ),
            );
            setNote(
              "Confirm that the map shows the correct business name and office address before saving.",
            );
          }}
        >
          Find office on map
        </button>
      )}
      <details open={!api || !!preview}>
        <summary>Connect an embedded Google map</summary>
        <p>
          Open the business on Google Maps. Choose Share, then Embed a map and
          Copy HTML. Check the name and address in the preview.
        </p>
        <label>
          Map embed code
          <textarea
            rows={3}
            value={embed}
            onChange={(e) => {
              setEmbed(e.target.value);
              setPreview("");
            }}
          />
        </label>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => {
            const url = readEmbed(embed);
            setPreview(url || "");
            setNote(
              url ? "" : "Paste the embed HTML or embed URL from Google Maps.",
            );
          }}
        >
          Preview map
        </button>
        {preview && (
          <>
            <iframe
              className="office-map"
              src={preview}
              title="Preview of selected Google Maps listing"
            />
            <button
              className="btn"
              disabled={busy}
              onClick={() => save(null, preview)}
            >
              Use this map
            </button>
          </>
        )}
      </details>
      <p role="status">{busy ? "Contacting the listing service…" : note}</p>
      <PortraitEditor slug={slug} name={attorney.name} />
    </section>
  );
}
export default function MapsManager({
  attorneys,
  mappings,
  initialSlug,
  api,
}: {
  attorneys: Attorney[];
  mappings: Record<string, MapListing>;
  initialSlug: string;
  api: boolean;
}) {
  const [text, setText] = useState(""),
    [selected, setSelected] = useState(initialSlug),
    [links, setLinks] = useState(mappings);
  const list = attorneys.filter((a) =>
    [a.name, a.firm, a.city, a.state]
      .join(" ")
      .toLowerCase()
      .includes(text.trim().toLowerCase()),
  );
  const a = attorneys.find((a) => a.slug === selected);
  return (
    <>
      <label className="map-filter">
        Find an attorney or office
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Name, law firm or city"
        />
      </label>
      <label className="map-filter">
        Attorney
        <select
          aria-label="Attorney"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">Select an attorney</option>
          {a && !list.some((row) => row.slug === selected) && (
            <option value={a.slug}>{a.name}</option>
          )}
          {list.map((row) => (
            <option key={row.slug} value={row.slug}>
              {row.name} · {row.city}, {row.state}
              {links[row.slug] ? " · connected" : ""}
            </option>
          ))}
        </select>
      </label>
      {!list.length && <p>No matching attorneys.</p>}
      {a && (
        <Editor
          key={a.slug}
          attorney={a}
          listing={links[a.slug] || null}
          api={api}
          onSave={(v) =>
            setLinks((old) => {
              const next = { ...old };
              if (v) next[a.slug] = v;
              else delete next[a.slug];
              return next;
            })
          }
        />
      )}
    </>
  );
}
