"use server";
import { authorizedDb } from "@/lib/editor";
import { redirect } from "next/navigation";
import { slug, stateNames } from "@/lib/states";
export async function publishCandidate(form: FormData) {
  const db = await authorizedDb();
  if (!db) redirect("/admin/");
  const value = (k: string) => String(form.get(k) || "").trim();
  const state = value("stateCode").toUpperCase(),
    url = value("practiceUrl");
  if (
    !Object.hasOwn(stateNames, state) ||
    !url.startsWith("https://") ||
    !value("name") ||
    !value("firm") ||
    !value("city")
  )
    redirect("/admin/?notice=candidate-invalid");
  const { error } = await db.rpc("publish_researched_candidate", {
    p_key: value("key"),
    p_profile: {
      name: value("name"),
      slug: slug(value("slug")),
      firm: value("firm"),
      firmSlug: slug(value("firm")),
      city: value("city"),
      stateCode: state,
      practiceUrl: url,
      website: url,
      summary: value("summary"),
      zip: value("zip") || null,
      phone: null,
    },
  });
  redirect(
    "/admin/?notice=" + (error ? "candidate-invalid" : "candidate-saved"),
  );
}
