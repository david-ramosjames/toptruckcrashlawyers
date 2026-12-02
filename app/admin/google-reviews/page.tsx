import Link from "next/link";
import { authorizedDb } from "@/lib/editor";
import { connected } from "@/lib/data";
import MapsManager from "@/components/MapsManager";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Google reviews · Editorial workspace",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ attorney?: string }>;
}) {
  const db = connected ? await authorizedDb() : null;
  if (!db)
    return (
      <div className="wrap interior">
        <h1>Google reviews</h1>
        <Link className="btn" href="/admin/">
          Sign in to the editorial workspace
        </Link>
      </div>
    );
  const [att, maps] = await Promise.all([
    db
      .from("attorneys")
      .select(
        "slug,name:profile->>name,firm:profile->>firm,city:profile->>city,state:profile->>stateCode",
      )
      .eq("published", true)
      .order("slug"),
    db
      .from("attorney_maps")
      .select("attorney_slug,place_id,embed_url,listing_kind,checked_at"),
  ]);
  if (att.error || maps.error) throw Error("Office listings unavailable.");
  const requested = (await searchParams).attorney;
  return (
    <div className="wrap interior">
      <Link className="inline" href="/admin/">
        Editorial workspace
      </Link>
      <h1>Google reviews</h1>
      <MapsManager
        initialSlug={att.data.find((row) => row.slug === requested)?.slug || ""}
        attorneys={att.data}
        mappings={Object.fromEntries(
          maps.data.map((row) => [row.attorney_slug, row]),
        )}
        api={Boolean(process.env.GOOGLE_PLACES_API_KEY)}
      />
    </div>
  );
}
