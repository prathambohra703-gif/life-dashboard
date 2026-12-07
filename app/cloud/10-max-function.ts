// Life Dashboard: "Max", the meal agent, powered by Google Gemini (free key).
// Supabase > Edge Functions > new function named "max" (turn "Verify JWT" OFF; this function checks the sign-in itself).
// Secret it needs: GEMINI_API_KEY (free, from aistudio.google.com > Get API key). Optional secret: GEMINI_MODEL.
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "Max is not switched on yet" }, 503);
  // only the signed-in owner may use the key
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json({ error: "Not signed in" }, 401);
  let body: { prompt?: unknown; images?: { type?: string; data?: string }[] };
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const images = Array.isArray(body.images) ? body.images.slice(0, 4) : [];
  const parts: unknown[] = images
    .filter((i) => i && typeof i.data === "string" && i.data.length > 0)
    .map((i) => ({ inline_data: { mime_type: String(i.type || "image/jpeg"), data: i.data } }));
  parts.push({ text: String(body.prompt ?? "").slice(0, 20000) });
  // Google retires and overloads models often, so try a list in order and move on when one is busy or gone.
  const models = [Deno.env.get("GEMINI_MODEL"), "gemini-3.5-flash", "gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-flash-lite-latest"]
    .filter((m, i, a): m is string => !!m && a.indexOf(m) === i);
  let j: any = null, last = "", busy = false;
  for (const model of models) {
    let r: Response;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": key, "content-type": "application/json" },
        body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json", temperature: 0.2 } }),
        signal: AbortSignal.timeout(40000),
      });
    } catch { last = "Max could not be reached. Try again."; continue; }
    // never log the prompt or the images
    const body2 = await r.json().catch(() => null);
    if (r.ok) { j = body2; break; }
    if (r.status === 429) busy = true;
    last = body2?.error?.message ?? `Max request failed (${r.status})`;
    if (![404, 429, 500, 503].includes(r.status)) break;
  }
  if (!j) return busy ? json({ error: "Max is busy (free limit reached). Try again in a minute." }, 429) : json({ error: last || "Max request failed" }, 502);
  const text = ((j?.candidates?.[0]?.content?.parts ?? []) as { text?: string }[]).map((c) => c.text ?? "").join("");
  const m = text.match(/\{[\s\S]*\}/);
  try { return json({ result: JSON.parse(m ? m[0] : text) }); } catch { return json({ error: "Max's reply was not valid JSON. Try again." }, 502); }
});
