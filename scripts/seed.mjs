import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import postgres from "postgres";
const file = (p) => new URL("../" + p, import.meta.url);
const read = (p) => JSON.parse(readFileSync(file(p), "utf8"));
const attorneys = read("data/attorneys.json"),
  editorial = read("data/editorial.json");
const states = JSON.parse(readFileSync(file("data/states.json"), "utf8"));
const evidence = attorneys.flatMap((a) => [
  {
    attorney_slug: a.slug,
    kind: "practice",
    source_url: a.practiceUrl || a.sourceUrl,
    checked_on: a.checkedAt,
    details: { summary: a.summary },
  },
  ...a.certifications.map((c) => ({
    attorney_slug: a.slug,
    kind: "certification",
    source_url: c.sourceUrl,
    checked_on: a.checkedAt,
    details: c,
  })),
  ...a.barAdmissions.map((b) => ({
    attorney_slug: a.slug,
    kind: "bar",
    source_url: b.sourceUrl,
    checked_on: b.checkedAt,
    details: b,
  })),
]);
const query = [];
function insert(table, keys, records, types) {
  if (!records.length) return;
  const data = JSON.stringify(records);
  let tag = "$seed$";
  while (data.includes(tag)) tag = tag.replace("seed", "seedx");
  query.push(
    "insert into public." +
      table +
      " (" +
      keys.join(",") +
      ") select " +
      keys.join(",") +
      " from jsonb_to_recordset(" +
      tag +
      data +
      tag +
      "::jsonb) as r(" +
      keys.map((k, i) => k + " " + types[i]).join(",") +
      ") on conflict do nothing;",
  );
}
insert(
  "states",
  ["code", "name"],
  Object.entries(states).map(([code, name]) => ({ code, name })),
  ["text", "text"],
);
insert(
  "law_firms",
  ["slug", "name"],
  attorneys.map((a) => ({ slug: a.firmSlug, name: a.firm })),
  ["text", "text"],
);
insert(
  "attorneys",
  ["slug", "firm_slug", "state_code", "profile", "published"],
  attorneys.map((a) => ({
    slug: a.slug,
    firm_slug: a.firmSlug,
    state_code: a.stateCode,
    profile: a,
    published: true,
  })),
  ["text", "text", "text", "jsonb", "boolean"],
);
insert(
  "attorney_evidence",
  ["attorney_slug", "kind", "source_url", "checked_on", "details"],
  evidence,
  ["text", "text", "text", "date", "jsonb"],
);
insert(
  "editorial_content",
  ["kind", "slug", "position", "document", "published"],
  Object.entries(editorial).flatMap(([kind, docs]) =>
    Array.isArray(docs)
      ? docs.map((document, i) => ({
          kind,
          slug: document.slug,
          position: i,
          document,
          published: true,
        }))
      : [],
  ),
  ["text", "text", "int", "jsonb", "boolean"],
);
if (existsSync(file("data/research-candidates.json")))
  insert(
    "research_candidates",
    ["key", "record"],
    read("data/research-candidates.json").map((record) => ({
      key: createHash("sha256")
        .update([record.name, record.firm, record.stateCode].join("|"))
        .digest("hex"),
      record,
    })),
    ["text", "jsonb"],
  );
const sql = query.join("\n");
if (process.argv.includes("--sql")) process.stdout.write(sql);
else {
  if (!process.env.DATABASE_URL) throw Error("DATABASE_URL is required");
  const db = postgres(process.env.DATABASE_URL, {
    ssl: "require",
    prepare: false,
  });
  try {
    await db.begin(async (tx) => {
      await tx.unsafe(sql).simple();
    });
    console.log("Directory seed complete.");
  } finally {
    await db.end();
  }
}
