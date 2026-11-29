import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHmac } from "node:crypto";
import { dbUrl, origin } from "@/lib/data";
export async function POST(req: Request) {
  const f = await req.formData();
  const field = (k: string) => String(f.get(k) || "").trim();
  const k = field("kind");
  if (!["submit-attorney", "claim-profile"].includes(k))
    return new Response("Invalid form", { status: 400 });
  const back = (s: string) =>
    NextResponse.redirect(new URL("/" + k + "/?status=" + s, origin), 303);
  const source = field("source"),
    email = field("email"),
    subject = field("subject"),
    msg = field("message");
  if (
    !/^https?:\/\//i.test(source) ||
    source.length > 1500 ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    email.length > 254 ||
    !subject ||
    subject.length > 180 ||
    msg.length < 10 ||
    msg.length > 1500
  )
    return back("invalid");
  if (field("company_url")) return back("received");
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !dbUrl) return back("unavailable");
  const db = createClient(dbUrl, key, { auth: { persistSession: false } });
  const ip =
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0] || "local";
  const { error } = await db.rpc("submit_directory_request", {
    p_bucket: createHmac("sha256", key).update(ip).digest("hex"),
    p_kind: k,
    p_email: email,
    p_subject: subject,
    p_source: source,
    p_message: msg,
  });
  return back(error ? "unavailable" : "received");
}
