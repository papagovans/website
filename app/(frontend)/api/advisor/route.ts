import { advisorFor } from "@/lib/advisor";

/* The calendar's question after a sales form: whose is this person? The answer
   is one name, never anything else about them. Unknown people, bad input and
   HubSpot trouble all get the form's own pick back, so nobody is left without
   a calendar. The landing pages (go.papagovans.com) ask here too. They send
   plain text, which browsers allow across sites without a preflight.
   ponytail: origin check only, a Vercel firewall rate rule if it is ever probed. */
const ORIGINS = ["https://papagovans.com", "https://www.papagovans.com", "https://go.papagovans.com"];
const API = "https://api.hubapi.com/crm/v3/objects";

export async function POST(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  if (!ORIGINS.includes(origin)) return new Response(null, { status: 403 });
  const headers = { "Access-Control-Allow-Origin": origin, "Cache-Control": "no-store", Vary: "Origin" };
  const body = await req.json().catch(() => null);
  const pick = ["rachel", "lexys"].includes(body?.pick) ? (body.pick as string) : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return Response.json({ advisor: pick }, { headers });
  try {
    return Response.json({ advisor: await lookup(email, pick) }, { headers });
  } catch (e) {
    console.error("advisor lookup failed:", e instanceof Error ? e.message : "unknown");
    return Response.json({ advisor: pick }, { headers });
  }
}

async function lookup(email: string, pick: string) {
  const signal = AbortSignal.timeout(2500);
  const auth = { Authorization: `Bearer ${process.env.HUBSPOT_CALENDAR_KEY}`, "Content-Type": "application/json" };
  const r = await fetch(`${API}/contacts/${encodeURIComponent(email)}?idProperty=email&properties=hubspot_owner_id,lead_owner_day_one,lifecyclestage&associations=deals`, { headers: auth, signal, cache: "no-store" });
  if (r.status === 404) return advisorFor(null, false, pick);
  if (!r.ok) throw new Error(`contact ${r.status}`);
  const c = await r.json();
  const ids = [...new Set<string>((c.associations?.deals?.results ?? []).map((d: { id: string }) => d.id))].slice(0, 100);
  if (!ids.length) return advisorFor(c.properties, false, pick);
  const d = await fetch(`${API}/deals/batch/read`, { method: "POST", headers: auth, signal, cache: "no-store", body: JSON.stringify({ properties: ["hs_is_closed"], inputs: ids.map((id) => ({ id })) }) });
  if (!d.ok) throw new Error(`deals ${d.status}`);
  const deals: { properties: { hs_is_closed?: string } }[] = (await d.json()).results;
  return advisorFor(c.properties, deals.some((x) => x.properties.hs_is_closed !== "true"), pick);
}
