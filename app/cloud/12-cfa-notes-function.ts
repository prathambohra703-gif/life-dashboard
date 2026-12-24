// Life Dashboard: receives CFA notes from the daily Mac job (tools/mac/cfa_sync.py) and saves them in the notes collection.
// Supabase > Edge Functions > new function named "cfa-notes" (turn "Verify JWT" OFF; this function checks its own sync token).
// No secrets to type in: the SHA-256 (lowercase hex) of the Mac's sync token is saved in the owner's record meta / cfa-sync-key, field sha256.
// Optional secrets: CFA_SYNC_TOKEN (the token itself, also accepted) and OWNER_EMAIL (needed only if there is more than one sign-in).
import { createClient } from "npm:@supabase/supabase-js@2";

// --- validator start (pure; tools/tests/test_cfa_sync.py runs this block on its own)
const MAX_PUT = 40, MAX_DEL = 200, MAX_BODY = 5 * 1024 * 1024, MAX_MD = 1.5 * 1024 * 1024;
const KEYS = ["id", "course", "path", "title", "kind", "md", "updatedAt"];
export type Note = { id: string; course: string; path: string; title: string; kind: string; md: string; updatedAt: number };
export type Checked = { ok: true; put: Note[]; del: string[] } | { ok: false; status: number; error: string };

function goodPath(p: unknown): boolean {
  return typeof p === "string" && p.endsWith(".md") && p.length <= 300 && !p.startsWith("/") && !p.includes("\\")
    && !/[\u0000-\u001f\u007f-\u009f]/.test(p) && !p.split("/").includes("..");
}

export function validate(body: unknown): Checked {
  const bad = (error: string, status = 400): Checked => ({ ok: false, status, error });
  if (!body || typeof body !== "object" || Array.isArray(body)) return bad("body must be an object");
  const b = body as { put?: unknown; del?: unknown };
  if (Object.keys(b).some((k) => k !== "put" && k !== "del")) return bad("unknown key in body");
  const put = b.put ?? [], del = b.del ?? [];
  if (!Array.isArray(put) || !Array.isArray(del)) return bad("put and del must be lists");
  if (put.length > MAX_PUT) return bad("too many puts", 413);
  if (del.length > MAX_DEL) return bad("too many dels", 413);
  for (const n of put) {
    const name = String(n?.id ?? "(no id)").slice(0, 320);
    const no = (why: string, status = 400) => bad(`bad note ${name}: ${why}`, status);
    if (!n || typeof n !== "object" || Array.isArray(n)) return no("not an object");
    if (Object.keys(n).some((k) => !KEYS.includes(k))) return no("unknown key");
    if (!goodPath(n.path)) return no("path");
    if (n.id !== "CFA|" + n.path) return no("id");
    if (n.course !== "CFA") return no("course");
    if (n.kind !== "cfa") return no("kind");
    if (typeof n.title !== "string" || n.title.length > 200 || n.title.includes("\u0000")) return no("title");
    if (typeof n.md !== "string" || n.md.includes("\u0000")) return no("md");
    if (new TextEncoder().encode(n.md).length > MAX_MD) return no("md too large", 413);
    if (!Number.isSafeInteger(n.updatedAt) || n.updatedAt <= 0) return no("updatedAt");
  }
  for (const id of del) {
    if (typeof id !== "string" || !id.startsWith("CFA|") || !goodPath(id.slice(4))) return bad(`bad del id ${String(id).slice(0, 320)}`);
  }
  return { ok: true, put: put as Note[], del: del as string[] };
}
// --- validator end

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

const sha256hex = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

// constant time: no early exit (both sides are 64-character hex digests)
function sameHex(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// read at most MAX_BODY bytes; null if the body is larger
async function readBody(req: Request): Promise<string | null> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return null;
  const reader = req.body?.getReader();
  if (!reader) return "";
  const dec = new TextDecoder();
  let out = "", size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out + dec.decode();
    size += value.length;
    if (size > MAX_BODY) { await reader.cancel(); return null; }
    out += dec.decode(value, { stream: true });
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const given = req.headers.get("x-sync-token") ?? "";
  if (!given) return json({ error: "Wrong sync token" }, 401);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  const ownerEmail = Deno.env.get("OWNER_EMAIL")?.toLowerCase();
  const { data: list, error: listError } = await sb.auth.admin.listUsers({ page: 1, perPage: ownerEmail ? 1000 : 2 });
  const users = list?.users ?? [];
  const owner = ownerEmail ? users.find((u) => u.email?.toLowerCase() === ownerEmail) : users.length === 1 ? users[0] : undefined;
  if (listError || !owner?.email) return json({ error: "owner not found" }, 500);
  const email = owner.email;

  // only the owner's own row counts, so no other sign-in can register a token
  const { data: keys, error: keyError } = await sb.from("records").select("flat").eq("user_id", owner.id).eq("col", "meta").eq("id", "cfa-sync-key");
  if (keyError) return json({ error: "read failed" }, 500);
  const flat = keys?.[0]?.flat;
  const stored = flat && !flat.$del && /^[0-9a-f]{64}$/.test(flat.sha256) ? flat.sha256 as string : "";
  const env = Deno.env.get("CFA_SYNC_TOKEN");
  if (!stored && !env) return json({ error: "CFA sync is not switched on yet" }, 503);
  const hash = await sha256hex(given);
  const byRow = !!stored && sameHex(hash, stored);
  const byEnv = !!env && sameHex(hash, await sha256hex(env));
  if (!byRow && !byEnv) return json({ error: "Wrong sync token" }, 401);
  const text = await readBody(req);
  if (text === null) return json({ error: "body too large" }, 413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({ error: "body is not JSON" }, 400); }
  const v = validate(body);
  if (!v.ok) return json({ error: v.error }, v.status);

  // never log note text or the token
  const save = async (id: string, data: Record<string, unknown>) => {
    const { error } = await sb.rpc("service_put", { p_email: email, p_col: "notes", p_id: id, p_data: data });
    if (error) throw new Error("write failed");
  };
  try {
    for (const { id, ...data } of v.put) {
      const { data: rows, error } = await sb.from("records").select("flat").eq("col", "notes").eq("id", id);
      if (error) throw new Error("read failed");
      // a note that was deleted earlier and is back on the Mac must show again
      const deleted = (rows ?? []).some((r) => r.flat && "$del" in r.flat);
      await save(id, deleted ? { ...data, $del: false } : data);
    }
    for (const id of v.del) await save(id, { $del: true, md: "" });
  } catch (e) {
    console.error("cfa-notes:", (e as Error).message);
    return json({ error: (e as Error).message }, 500);
  }
  return json({ ok: true, put: v.put.length, del: v.del.length });
});
