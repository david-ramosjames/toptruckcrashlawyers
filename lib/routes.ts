import { getAttorneys, getEditorial } from "./data";
import { slug, stateNames } from "./states";
import type { Article, Attorney } from "./types";
export const pages: Record<string, [string, string]> = {
  states: [
    "Browse attorneys by state",
    "Explore current directory coverage across the United States.",
  ],
  rankings: [
    "Truck accident attorney directory",
    "Explore source-linked profiles, compare attorneys, and see the evidence behind each listing.",
  ],
  search: [
    "Search the directory",
    "Search by state, city, office ZIP code, attorney, or law firm.",
  ],
  compare: [
    "Compare attorneys",
    "Review up to three attorneys side by side using their published source records.",
  ],
  guides: [
    "Truck accident legal guides",
    "Practical reading on choosing counsel, preparing questions, and understanding trucking evidence.",
  ],
  statistics: [
    "Truck accident research",
    "Explore public crash data, definitions, and downloadable tables.",
  ],
  "truck-accident-laws": [
    "State legal resources",
    "Find official legal references and reporting resources for your state.",
  ],
  faq: [
    "Frequently asked questions",
    "Answers to common questions about hiring counsel, evidence, and the directory.",
  ],
  methodology: [
    "How the directory works",
    "Learn how profiles are sourced and what an attorney needs before a numerical ranking can be published.",
  ],
  "editorial-policy": [
    "Editorial policy and disclosures",
    "How sources, claims, corrections, and affiliations are handled.",
  ],
  privacy: [
    "Privacy and terms",
    "How this directory handles searches, profile submissions, and links to law firms.",
  ],
  "submit-attorney": [
    "Suggest an attorney",
    "Send a public professional profile for editorial review.",
  ],
  "claim-profile": [
    "Claim or correct a profile",
    "Identify the profile and share a source that supports your request.",
  ],
};
export type Route = {
  kind: string;
  title: string;
  desc: string;
  path: string;
  index: boolean;
  list?: Attorney[];
  article?: Article;
  person?: Attorney;
  state?: string;
  city?: string;
  parent?: [string, string];
};
export async function resolve(parts: string[]): Promise<Route | null> {
  const [kind, id] = parts,
    path = "/" + parts.join("/") + "/";
  if (parts.length > 2) return null;
  if (parts.length === 1 && pages[kind])
    return {
      kind,
      title: pages[kind][0],
      desc: pages[kind][1],
      path,
      index: ![
        "search",
        "compare",
        "submit-attorney",
        "claim-profile",
      ].includes(kind),
    };
  const [all, ed] = await Promise.all([getAttorneys(), getEditorial()]);
  if (id && kind === "attorneys") {
    const a = all.find((x) => x.slug === id);
    return a
      ? {
          kind: "person",
          title: a.name,
          desc: [a.firm, a.city + ", " + a.state].join(" · "),
          path,
          person: a,
          index: Boolean(a.summary && a.sourceUrl && a.firm),
          parent: [a.state, "/" + slug(a.state) + "/"],
        }
      : null;
  }
  if (id && kind === "law-firms") {
    const list = all.filter((a) => a.firmSlug === id);
    return list.length
      ? {
          kind: "firm",
          title: list[0].firm,
          desc: "Directory attorneys affiliated with " + list[0].firm + ".",
          path,
          list,
          index: list.length > 1,
          parent: ["Directory", "/rankings/"],
        }
      : null;
  }
  if (id && ["guides", "truck-accident-laws", "statistics"].includes(kind)) {
    const article = (
      kind === "guides"
        ? ed.guides
        : kind === "statistics"
          ? ed.research
          : ed.laws
    ).find((a) => a.slug === id);
    return article
      ? {
          kind: "article",
          title: article.title,
          desc: article.description,
          path,
          article,
          index: kind !== "truck-accident-laws",
          parent: [pages[kind][0], "/" + kind + "/"],
        }
      : null;
  }
  const state = Object.values(stateNames).find((s) => slug(s) === kind);
  if (!state) return null;
  const list = all.filter(
    (a) => a.state === state && (!id || slug(a.city) === id),
  );
  if (id && !list.length) return null;
  const city = id ? list[0].city : undefined;
  return {
    kind: "geo",
    title: "Truck accident attorneys in " + (city ? city + ", " : "") + state,
    desc: list.length
      ? "Compare public professional records for attorneys with offices in " +
        (city || state) +
        "."
      : "Directory coverage for " + state + " is under research.",
    path,
    list,
    state,
    city,
    index: list.length >= 2,
    parent: city ? [state, "/" + kind + "/"] : ["States", "/states/"],
  };
}
export async function inventory() {
  const [rows, ed] = await Promise.all([getAttorneys(), getEditorial()]);
  const groups: Record<string, string[]> = {
    pages: [
      "/",
      "/states/",
      "/rankings/",
      "/guides/",
      "/statistics/",
      "/faq/",
      "/methodology/",
      "/editorial-policy/",
      "/privacy/",
      "/truck-accident-laws/",
    ],
    states: [],
    cities: [],
    attorneys: [],
    firms: [],
    guides: ed.guides.map((a) => "/guides/" + a.slug + "/"),
    research: ed.research.map((a) => "/statistics/" + a.slug + "/"),
  };
  const counts = new Map<string, number>();
  for (const a of rows) {
    for (const p of [
      "/" + slug(a.state) + "/",
      "/" + slug(a.state) + "/" + slug(a.city) + "/",
      "/law-firms/" + a.firmSlug + "/",
    ])
      counts.set(p, (counts.get(p) || 0) + 1);
    if (a.summary && a.sourceUrl && a.firm)
      groups.attorneys.push("/attorneys/" + a.slug + "/");
  }
  for (const [p, c] of counts)
    if (c >= 2)
      groups[
        p.startsWith("/law-firms/")
          ? "firms"
          : p.split("/").length === 3
            ? "states"
            : "cities"
      ].push(p);
  return groups;
}
