import { listSearchEntries } from "@/lib/content";

/* What the header search looks through (components/SiteSearch.tsx). Kept for
   ten minutes, so a build published in /admin can be found soon after without
   the search asking the database on every visit. */
export const dynamic = "force-static";
export const revalidate = 600;

export async function GET() {
  return Response.json(await listSearchEntries());
}
