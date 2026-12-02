import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolve, type Route } from "@/lib/routes";
import {
  getAttorneys,
  getEditorial,
  getRankings,
  publicDb,
  connected,
} from "@/lib/data";
import { slug, stateNames } from "@/lib/states";
import lawyerResources from "@/data/state-lawyer-resources.json";
import type { Attorney, Editorial, Ranking } from "@/lib/types";
import { Breadcrumbs, JsonLd, absolute } from "@/lib/seo";
import Directory from "@/components/Directory";
import { SearchBox } from "@/components/Chrome";
import { Library, Questions, ReadArticle, Sources } from "@/components/Content";
import Policies from "@/components/Policies";
import Submission from "@/components/Submission";
import OfficeReviews from "@/components/OfficeReviews";
import { ExternalLink } from "lucide-react";
export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const one = (v: string | string[] | undefined) =>
  typeof v === "string" ? v : "";
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const route = await resolve((await params).path);
  if (!route) return {};
  const query = await searchParams;
  const filtered = Object.keys(query).length > 0;
  return {
    title:
      route.kind === "person"
        ? route.title + " – " + route.person!.state + " Truck Accident Attorney"
        : route.title,
    description: route.desc,
    alternates: { canonical: route.path },
    robots: { index: route.index && !filtered, follow: true },
  };
}
type Person = Attorney & {
  practiceUrl?: string;
  officeUrl?: string;
  evidenceBasis?: string;
  certifications?: {
    name: string;
    issuer: string;
    since: number;
    sourceUrl: string;
  }[];
  barAdmissions?: {
    stateCode: string;
    number: string;
    statusAsListed: string;
    sourceUrl: string;
    checkedAt: string;
    disciplineUrl?: string;
    disciplineSummary?: string;
  }[];
};
async function Profile({ a, rank }: { a: Person; rank?: Ranking }) {
  const url = "/attorneys/" + a.slug + "/";
  const listing = connected ? (await publicDb().from("attorney_maps").select("place_id,embed_url,listing_kind,checked_at").eq("attorney_slug",a.slug).maybeSingle()).data : null;
  return (
    <div className="split">
      <div className="prose">
        <h2>{a.evidenceBasis === "firm-team" ? "Truck accident practice at this firm" : "Trucking litigation experience"}</h2>
        <p>{a.summary}</p>
        <dl className="detailsgrid">
          <div>
            <dt>Law firm</dt>
            <dd>
              <a href={a.website || "/law-firms/" + a.firmSlug + "/"}>{a.firm}</a>
            </dd>
          </div>
          <div>
            <dt>Listed office</dt>
            <dd>
              <a href={"/" + slug(a.state) + "/" + slug(a.city) + "/"}>
                {a.city}, {a.stateCode} {a.zip}
              </a>
            </dd>
          </div>
        </dl>
        <OfficeReviews slug={a.slug} name={a.name} firm={a.firm} location={a.city + ", " + a.stateCode} listing={listing} api={Boolean(process.env.GOOGLE_PLACES_API_KEY)} />
        {!!a.certifications?.length && (
          <>
            <h2>Certification records</h2>
            {a.certifications.map((c) => (
              <p key={c.name}>
                <strong>{c.name}</strong> · {c.issuer}, since {c.since}.{" "}
                <a href={c.sourceUrl}>Issuer record</a>
              </p>
            ))}
          </>
        )}
        {!!a.barAdmissions?.length && (
          <>
            <h2>Bar records</h2>
            {a.barAdmissions.map((b) => (
              <p key={b.sourceUrl}>
                {b.stateCode}{b.number && " · Bar #" + b.number} · {b.statusAsListed} as of{" "}
                {b.checkedAt}. <a href={b.sourceUrl}>Check current status</a>
                {b.disciplineUrl && b.disciplineSummary && (
                  <><br />{b.disciplineSummary} <a href={b.disciplineUrl}>Court order</a></>
                )}
              </p>
            ))}
          </>
        )}
        {!a.barAdmissions?.length && (
          <p className="muted">State license check pending.</p>
        )}
        <h2>Directory review</h2>
        <p>
          {rank
            ? rank.score + "/100. " + rank.explanation
            : "Unranked. The directory has linked public evidence for this listing. A numerical score requires a separate eligibility and evidence review."}{" "}
          <a href="/methodology/">Read the methodology</a>
        </p>
        <Sources
          items={[
            { label: a.sourceLabel, url: a.sourceUrl },
            ...(a.portraitSource && ![a.sourceUrl,a.officeUrl,a.practiceUrl].includes(a.portraitSource)
              ? [{label:"Portrait source",url:a.portraitSource}] : []),
            ...(a.officeUrl && a.officeUrl !== a.sourceUrl && a.officeUrl !== a.practiceUrl
              ? [{ label: "Attorney or office listing", url: a.officeUrl }]
              : []),
            ...(a.practiceUrl && a.practiceUrl !== a.sourceUrl
              ? [
                  {
                    label: "Firm biography or practice evidence",
                    url: a.practiceUrl,
                  },
                ]
              : []),
          ]}
        />
        <p className="muted">Source checked {a.checkedAt}.</p>
      </div>
      <aside className="side">
        <h3>Contact {a.name}</h3>
        <p>
          {a.firm}
          <br />
          {a.city}, {a.stateCode}
        </p>
        {a.phone && (
          <a className="inline" href={"tel:" + a.phone.replace(/[^+0-9]/g, "")}>
            {a.phone}
          </a>
        )}
        <hr />
        <a href={"/claim-profile/?person=" + encodeURIComponent(a.name)}>
          Claim or correct this profile
        </a>
      </aside>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: absolute(url),
          mainEntity: {
            "@type": "Person",
            name: a.name,
            description: a.summary,
            ...(a.portraitSource ? {image:a.portraitUrl || absolute("/images/attorneys/"+a.slug+".webp")} : {}),
            worksFor: { "@type": "LegalService", name: a.firm, url: a.website || undefined },
            sameAs: a.evidenceBasis === "firm-team" ? a.officeUrl && [a.officeUrl] : [a.sourceUrl],
          },
        }}
      />
    </div>
  );
}
function Compare({ rows }: { rows: Person[] }) {
  if (rows.length < 2)
    return (
      <div className="notice">
        Select two or three attorneys in the{" "}
        <a className="inline" href="/rankings/">
          attorney directory
        </a>{" "}
        to compare their records.
      </div>
    );
  const fields: [string, (a: Person) => React.ReactNode][] = [
    ["Firm", (a) => a.firm],
    ["Office", (a) => a.city + ", " + a.stateCode],
    ["Trucking experience", (a) => a.summary],
    [
      "Certification",
      (a) =>
        a.certifications?.map((c) => c.name + " · " + c.issuer).join(", ") ||
        "Not documented here",
    ],
    [
      "Bar evidence",
      (a) =>
        a.barAdmissions
          ?.map((b) => b.statusAsListed + " (" + b.checkedAt + ")")
          .join(", ") || "Check with state bar",
    ],
    [
      "Source",
      (a) => (
        <a className="inline" href={a.sourceUrl}>
          {a.sourceLabel}
        </a>
      ),
    ],
    ["Checked", (a) => a.checkedAt],
  ];
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Profile detail</th>
            {rows.map((a) => (
              <th key={a.slug}>
                <a href={"/attorneys/" + a.slug + "/"}>{a.name}</a>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fields.map(([field, read]) => (
            <tr key={field}>
              <th scope="row">{field}</th>
              {rows.map((a) => (
                <td key={a.slug}>{read(a)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
async function Listing({
  r,
  rows,
  ed,
  q,
  page,
  ranks,
}: {
  r: Route;
  rows: Attorney[];
  ed: Editorial;
  q: string;
  page: number;
  ranks: Ranking[];
}) {
  let all = r.list || rows;
  if (r.kind === "search" && q) {
    if (connected) {
      const { data, error } = await publicDb().rpc("search_attorneys", {
        query_text: q,
      });
      if (error) throw Error("Search unavailable");
      all = data.map((v: { profile: Attorney }) => v.profile);
    } else {
      const terms = slug(q).split("-").filter(Boolean);
      all = all.filter((a) =>
        terms.every((t) =>
          slug(
            [a.name, a.firm, a.city, a.state, a.stateCode, a.zip].join(" "),
          ).includes(t),
        ),
      );
    }
  }
  const cityLinks =
    r.state && !r.city
      ? Array.from(new Set(all.map((x) => x.city))).sort()
      : [];
  const skip = (page - 1) * 12;
  const hits = all.slice(skip, skip + 12);
  const law = ed.laws.find((l) => l.state === r.state),
    stat = ed.research.find((s) => s.rows?.some((x) => x.label === r.state));
  const relevantRanks = ranks.filter((score) =>
    all.some((a) => a.slug === score.attorney_slug),
  );
  const stateResource = r.state && !r.city
    ? lawyerResources[r.state as keyof typeof lawyerResources]
    : undefined;
  function pageLink(p: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    params.set("page", String(p));
    return r.path + "?" + params;
  }
  return (
    <>
      {["search", "rankings"].includes(r.kind) && <SearchBox q={q} />}{" "}
      {cityLinks.length > 0 && (
        <div className="pills" aria-label="Cities">
          {cityLinks.map((c) => (
            <a className="pill" key={c} href={r.path + slug(c) + "/"}>
              {c}
            </a>
          ))}
        </div>
      )}
      {relevantRanks.length > 0 && (
        <>
          <h2>Reviewed scores</h2>
          {relevantRanks.map((s) => (
            <p key={s.attorney_slug + s.state_code}>
              <a
                className="inline"
                href={"/attorneys/" + s.attorney_slug + "/"}
              >
                {all.find((a) => a.slug === s.attorney_slug)?.name}
              </a>{" "}
              · {s.score}/100 · {s.state_code}
            </p>
          ))}
        </>
      )}
      <h2>
        {q
          ? "Results for “" + q + "”"
          : r.kind === "firm"
            ? "Attorneys at this firm"
            : "Attorney listings"}
      </h2>
      <p className="muted">
        {all.length} {all.length === 1 ? "profile" : "profiles"} · Alphabetical
        order
      </p>
      {hits.length ? (
        <Directory rows={hits} />
      ) : (
        <div className="notice">
          {all.length
            ? "This page has no profiles."
            : "No matching attorney profiles."}{" "}
          <a className="inline" href="/states/">
            Browse covered states
          </a>
        </div>
      )}
      <div className="pager">
        {page > 1 && <a href={pageLink(page - 1)}>Previous page</a>}
        {skip + 12 < all.length && <a href={pageLink(page + 1)}>Next page</a>}
      </div>
      {(law || stat || stateResource) && (
        <div className="prose">
          <h2>{r.state} resources</h2>
          {stateResource && (
            <p>
              <a href={stateResource}>Public resources for finding a lawyer in {r.state}</a>
            </p>
          )}
          {stat && (
            <p>
              {r.state} recorded{" "}
              <strong>
                {stat.rows?.find((x) => x.label === r.state)?.value}
              </strong>{" "}
              fatal crashes involving large trucks in {stat.year}.{" "}
              <a href={"/statistics/" + stat.slug + "/"}>
                Data and definitions
              </a>
            </p>
          )}
          {law && (
            <p>
              {law.description}{" "}
              <a href={"/truck-accident-laws/" + law.slug + "/"}>
                Read the state guide
              </a>
            </p>
          )}
          <a href="/guides/how-to-choose-a-truck-accident-lawyer/">
            Questions to ask an attorney
          </a>
        </div>
      )}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": r.kind === "firm" ? "LegalService" : "CollectionPage",
          name: r.title,
          url: absolute(r.path),
          ...(r.kind === "firm"
            ? {}
            : {
                mainEntity: {
                  "@type": "ItemList",
                  itemListElement: hits.map((a, i) => ({
                    "@type": "ListItem",
                    position: skip + i + 1,
                    name: a.name,
                    url: absolute("/attorneys/" + a.slug + "/"),
                  })),
                },
              }),
        }}
      />
    </>
  );
}
export default async function Page({ params, searchParams }: Props) {
  const r = await resolve((await params).path);
  if (!r) notFound();
  const sp = await searchParams;
  const [all, ed, ranks] = await Promise.all([
    getAttorneys(),
    getEditorial(),
    getRankings(),
  ]);
  let content: React.ReactNode;
  switch (r.kind) {
    case "geo":
    case "firm":
    case "search":
    case "rankings":
      content = (
        <Listing
          r={r}
          rows={all}
          ed={ed}
          q={one(sp.q).trim().slice(0, 120)}
          page={Math.max(1, Number.parseInt(one(sp.page)) || 1)}
          ranks={ranks}
        />
      );
      break;
    case "person":
      content = (
        <Profile
          a={r.person!}
          rank={ranks.find((s) => s.attorney_slug === r.person!.slug)}
        />
      );
      break;
    case "states": {
      const counts = new Map<string, number>();
      for (const attorney of all) {
        counts.set(attorney.stateCode, (counts.get(attorney.stateCode) ?? 0) + 1);
      }
      content = (
        <>
          <h2>All 50 states</h2>
          <p className="muted">{all.length} attorney profiles across {counts.size} states.</p>
          <nav className="statelist" aria-label="All 50 states">
            {Object.entries(stateNames).map(([code, name]) => {
              const count = counts.get(code) ?? 0;
              return (
                <a key={code} href={"/" + slug(name) + "/"}>
                  <strong>{name}</strong>
                  <span>{count === 0 ? "No profiles yet" : count === 1 ? "1 attorney" : count + " attorneys"}</span>
                </a>
              );
            })}
          </nav>
        </>
      );
      break;
    }
    case "article":
      content = <ReadArticle a={r.article!} path={r.path} />;
      break;
    case "guides":
    case "statistics":
    case "truck-accident-laws":
      content = (
        <Library
          items={
            r.kind === "guides"
              ? ed.guides
              : r.kind === "statistics"
                ? ed.research
                : ed.laws
          }
          base={r.path}
        />
      );
      break;
    case "compare":
      content = (
        <Compare
          rows={[...new Set(one(sp.ids).split(","))]
            .slice(0, 3)
            .map((id) => all.find((a) => a.slug === id))
            .filter((a): a is Attorney => !!a)}
        />
      );
      break;
    case "faq":
      content = <Questions items={ed.faqs} />;
      break;
    case "submit-attorney":
    case "claim-profile":
      content = (
        <Submission
          kind={r.kind}
          person={one(sp.person)}
          status={one(sp.status)}
        />
      );
      break;
    default:
      content = <Policies kind={r.kind} />;
  }
  return (
    <div className="wrap interior">
      <Breadcrumbs
        items={[...(r.parent ? [r.parent] : []), [r.title, r.path]]}
      />
      {r.kind === "person" && r.person ? <div className="intro profile-intro">
        {r.person.portraitSource && <img className="profile-portrait" width="144" height="176" src={r.person.portraitUrl || "/images/attorneys/"+r.person.slug+".webp"} referrerPolicy="no-referrer" alt={r.person.name} />}
        <div><h1>{r.person.name}</h1><p>{r.desc}</p>
          {r.person.website && <a className="btn profile-website" href={r.person.website}>Visit law firm website <ExternalLink size={16} aria-hidden="true" /></a>}
        </div>
      </div> : <div className="intro">
        <h1>{r.title}</h1>
        <p>{r.desc}</p>
      </div>}
      {content}
    </div>
  );
}
