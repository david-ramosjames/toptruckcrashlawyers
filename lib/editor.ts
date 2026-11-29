import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { dbUrl, dbKey } from "./data";
export async function editorDb() {
  if (!dbUrl || !dbKey) throw Error("Supabase is not configured");
  const jar = await cookies();
  return createServerClient(dbUrl, dbKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (entries) => {
        try {
          for (const { name, value, options } of entries)
            jar.set(name, value, options);
        } catch {
          /* Server components cannot refresh cookies; auth callbacks and actions can. */
        }
      },
    },
  });
}
export async function authorizedDb() {
  const db = await editorDb();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.rpc("is_directory_editor");
  return data === true ? db : null;
}
