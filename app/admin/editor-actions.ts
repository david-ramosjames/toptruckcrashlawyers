"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authorizedDb } from "@/lib/editor";
export async function updateWeights(form: FormData) {
  const db = await authorizedDb();
  if (!db) redirect("/admin/");
  const w = Object.fromEntries(
    [...form.entries()]
      .filter(([k]) => !k.startsWith("$"))
      .map(([k, v]) => [k, Number(v)]),
  );
  const { error } = await db.rpc("set_ranking_weights", { p_weights: w });
  if (error) redirect("/admin/?notice=weight-invalid");
  revalidatePath("/admin");
}
export async function reviewEligibility(form: FormData) {
  const db = await authorizedDb();
  if (!db) redirect("/admin/");
  const slug = String(form.get("slug")),
    state = String(form.get("state")).toUpperCase(),
    source = String(form.get("source"));
  const { data } = await db
    .from("attorney_evidence")
    .select("id,details")
    .eq("attorney_slug", slug)
    .eq("kind", "bar")
    .eq("source_url", source)
    .maybeSingle();
  if (!data || data.details.stateCode !== state)
    redirect("/admin/?notice=bar-invalid");
  const { error } = await db
    .from("attorney_evidence")
    .update({
      checked_on: new Date().toISOString().slice(0, 10),
      details: { ...data.details, eligible: form.get("eligible") === "yes" },
    })
    .eq("id", data.id);
  if (error) throw Error("Could not save source review");
  revalidatePath("/admin");
}
export async function editArticle(form: FormData) {
  const db = await authorizedDb();
  if (!db) redirect("/admin/");
  const kind = String(form.get("kind")),
    slug = String(form.get("slug"));
  const { data } = await db
    .from("editorial_content")
    .select("document")
    .eq("kind", kind)
    .eq("slug", slug)
    .single();
  if (!data) throw Error("Content not found");
  const doc = data.document;
  const value = String(form.get("description") || "")
    .trim()
    .slice(0, 8000);
  if (!value) throw Error("Text required");
  doc[kind === "faqs" ? "answer" : "description"] = value;
  if (Array.isArray(doc.sections))
    doc.sections = doc.sections.map(
      (s: { heading: string; body: string }, i: number) => ({
        ...s,
        body: String(form.get("section" + i) || s.body).slice(0, 16000),
      }),
    );
  const { error } = await db
    .from("editorial_content")
    .update({ document: doc })
    .eq("kind", kind)
    .eq("slug", slug);
  if (error) throw Error("Could not save content");
  revalidatePath("/admin");
}
