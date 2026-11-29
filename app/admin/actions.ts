"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { editorDb, authorizedDb } from "@/lib/editor";
import { origin } from "@/lib/data";
export async function signIn(f: FormData) {
  const email = String(f.get("email") || "")
    .trim()
    .toLowerCase();
  if (!email || email !== (process.env.EDITOR_EMAIL || "").toLowerCase())
    redirect("/admin/?notice=sent");
  const db = await editorDb();
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: origin + "/admin/auth/" },
  });
  redirect("/admin/?notice=" + (error ? "failed" : "sent"));
}
export async function signOut() {
  await (await editorDb()).auth.signOut();
  redirect("/admin/");
}
export async function moderate(f: FormData) {
  const db = await authorizedDb();
  if (!db) redirect("/admin/");
  const table = String(f.get("table")),
    id = String(f.get("id")),
    status = String(f.get("status"));
  if (
    !["research_candidates", "profile_requests"].includes(table) ||
    !["pending", "reviewed", "dismissed"].includes(status)
  )
    throw Error("Invalid review");
  const { error } = await db
    .from(table)
    .update(
      table === "research_candidates"
        ? { status, reviewed_at: new Date().toISOString() }
        : { status },
    )
    .eq(table === "research_candidates" ? "key" : "id", id);
  if (error) throw Error("Review could not be saved");
  revalidatePath("/admin");
}
export async function setPublication(f: FormData) {
  const db = await authorizedDb();
  if (!db) redirect("/admin/");
  const kind = String(f.get("kind")),
    slug = String(f.get("slug"));
  let query = db
    .from(kind === "attorney" ? "attorneys" : "editorial_content")
    .update({ published: f.get("show") === "yes" })
    .eq("slug", slug);
  if (kind !== "attorney") query = query.eq("kind", kind);
  const { error } = await query;
  if (error) throw Error("Publication could not be updated");
  revalidatePath("/admin");
}
export async function rank(f: FormData) {
  const db = await authorizedDb();
  if (!db) redirect("/admin/");
  let evidence;
  try {
    evidence = JSON.parse(String(f.get("evidence")));
  } catch {
    redirect("/admin/?notice=ranking-invalid");
  }
  const { error } = await db.rpc("record_reviewed_ranking", {
    p_slug: String(f.get("slug")),
    p_state: String(f.get("state")).toUpperCase(),
    p_bar: String(f.get("bar")),
    p_evidence: evidence,
    p_explanation: String(f.get("explanation")),
  });
  redirect("/admin/?notice=" + (error ? "ranking-invalid" : "ranking-saved"));
}
