import { NextResponse } from "next/server";
import { editorDb } from "@/lib/editor";
import { origin } from "@/lib/data";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  const db = await editorDb();
  const { error } = code
    ? await db.auth.exchangeCodeForSession(code)
    : { error: true };
  return NextResponse.redirect(
    new URL(error ? "/admin/?notice=failed" : "/admin/", origin),
  );
}
