/* Whose calendar someone sees after a sales form (owner 2026-12-28). Same
   order as HubSpot's workflow "LP Form - SDR Round Robin", so the calendar and
   the lead's owner agree. Any open deal is Jeremy's, whatever the owner fields say. */
const OWNERS: Record<string, string> = { "95020812": "rachel", "105805544": "lexys" };
const JEREMY = "530851649";

export type ContactFacts = { hubspot_owner_id?: string | null; lead_owner_day_one?: string | null; lifecyclestage?: string | null };

export function advisorFor(c: ContactFacts | null, hasOpenDeal: boolean, pick: string) {
  if (hasOpenDeal) return "jeremy";
  if (!c) return pick;
  /* The workflow leaves these two stages alone, so Jeremy keeps the ones that are his. */
  if (c.hubspot_owner_id === JEREMY && /^(opportunity|customer)$/.test(c.lifecyclestage ?? "")) return "jeremy";
  return OWNERS[c.lead_owner_day_one ?? ""] ?? OWNERS[c.hubspot_owner_id ?? ""] ?? pick;
}
