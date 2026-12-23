/*
 * The one place that knows where content physically lives. Everything the
 * site shows comes from the CMS (Payload, edited at /admin): pages, blog
 * posts, builds and the team. Templates call these functions and never touch
 * Payload directly.
 */
import "server-only";
import { unstable_cache } from "next/cache";
import { draftMode } from "next/headers";
import { getPayload } from "payload";
import config from "@payload-config";
import type { Build, Media, Post, Team } from "@/payload-types";
import { toWords, type SearchEntry } from "@/lib/search";
import { MENU_DEFAULTS, SITE_DEFAULTS, type Menus, type SiteInfo } from "@/lib/site";

export type { Build };

/* A build as the gallery and the photo wall need it: its name, its address
   and its main photo, without the other twenty photos. */
export type ProjectCard = { id: number; slug: string; path: string; title: string; summary: string; photo: Media };


export type { Post };

/* A tier page as its neighbours link to it: "Other build tiers". */
export type TierLink = { path: string; name: string; tagline: string; total: number; photo: Media | null };

const cms = () => getPayload({ config });

/* Published only, unless a signed-in editor is previewing (see
   app/(frontend)/api/preview). */
export async function getPost(slug: string): Promise<Post | null> {
  const draft = (await draftMode()).isEnabled;
  const { docs } = await (await cms()).find({
    collection: "posts",
    where: draft ? { slug: { equals: slug } } : { slug: { equals: slug }, _status: { equals: "published" } },
    draft,
    limit: 1,
    depth: 2,
  });
  return docs[0] ?? null;
}

export async function listPosts(): Promise<Post[]> {
  const { docs } = await (await cms()).find({
    collection: "posts",
    where: { _status: { equals: "published" } },
    sort: "-publishedDate",
    pagination: false,
    depth: 1,
  });
  return docs;
}

export type { Page as CmsPage } from "@/payload-types";

/* Same rules as posts: published only, unless an editor is previewing. */
export async function getCmsPage(slug: string) {
  const draft = (await draftMode()).isEnabled;
  const { docs } = await (await cms()).find({
    collection: "pages",
    where: draft ? { slug: { equals: slug } } : { slug: { equals: slug }, _status: { equals: "published" } },
    draft,
    limit: 1,
    depth: 2,
  });
  return docs[0] ?? null;
}

/* For the sitemap: published pages minus any ticked "Hide from Google", with
   when each last changed. */
export async function listSearchablePages(): Promise<{ slug: string; updatedAt: string }[]> {
  const { docs } = await (await cms()).find({
    collection: "pages",
    where: { _status: { equals: "published" }, hideFromSearch: { not_equals: true } },
    pagination: false,
    depth: 0,
    select: { slug: true, updatedAt: true },
  });
  return docs.flatMap((d) => (d.slug ? [{ slug: d.slug, updatedAt: d.updatedAt }] : []));
}

/* The same for builds. */
export async function listSearchableBuilds(): Promise<{ slug: string; updatedAt: string }[]> {
  const { docs } = await (await cms()).find({
    collection: "builds",
    where: { _status: { equals: "published" } },
    pagination: false,
    depth: 0,
    select: { slug: true, updatedAt: true },
  });
  return docs.flatMap((d) => (d.slug ? [{ slug: d.slug, updatedAt: d.updatedAt }] : []));
}

export async function listCmsPageSlugs(): Promise<string[]> {
  const { docs } = await (await cms()).find({
    collection: "pages",
    where: { _status: { equals: "published" } },
    pagination: false,
    depth: 0,
    select: { slug: true },
  });
  return docs.map((d) => d.slug).filter((s): s is string => Boolean(s));
}

/* Everyone on the Team list, in the order staff dragged them into. */
export async function listTeam(): Promise<Team[]> {
  const { docs } = await (await cms()).find({ collection: "team", where: { active: { not_equals: false } }, sort: "_order", pagination: false, depth: 1 });
  return docs;
}

/* Published only, unless an editor is previewing. */
export async function getBuild(slug: string): Promise<Build | null> {
  const draft = (await draftMode()).isEnabled;
  const { docs } = await (await cms()).find({
    collection: "builds",
    where: draft ? { slug: { equals: slug } } : { slug: { equals: slug }, _status: { equals: "published" } },
    draft,
    limit: 1,
    depth: 1,
  });
  return docs[0] ?? null;
}

export async function listBuildSlugs(): Promise<string[]> {
  const { docs } = await (await cms()).find({
    collection: "builds",
    where: { _status: { equals: "published" } },
    pagination: false,
    depth: 0,
    select: { slug: true },
  });
  return docs.map((d) => d.slug).filter((s): s is string => Boolean(s));
}

/* Newest first. Two queries rather than one deep one: populating every photo
   of every build would pull ~2,000 image records to use 115 of them. A build
   with no photos is left out, since it has nothing to show. */
export async function listProjectCards(): Promise<ProjectCard[]> {
  const payload = await cms();
  const { docs } = await payload.find({
    collection: "builds",
    where: { _status: { equals: "published" } },
    sort: "-finished",
    pagination: false,
    depth: 0,
    select: { slug: true, title: true, summary: true, photos: true },
  });
  const firstIds = docs.map((d) => (Array.isArray(d.photos) ? d.photos[0] : undefined)).filter((id): id is number => typeof id === "number");
  const { docs: photos } = await payload.find({
    collection: "media",
    where: { id: { in: firstIds } },
    pagination: false,
    depth: 0,
  });
  const byId = new Map(photos.map((m) => [m.id, m]));
  return docs.flatMap((d) => {
    const photo = Array.isArray(d.photos) ? byId.get(d.photos[0] as number) : undefined;
    return photo && d.slug ? [{ id: d.id, slug: d.slug, path: `/projects/${d.slug}/`, title: d.title, summary: d.summary, photo }] : [];
  });
}

/* Every published page carrying a Tier Page section, cheapest first. */
export async function listTierLinks(): Promise<TierLink[]> {
  const { docs } = await (await cms()).find({
    collection: "pages",
    where: { _status: { equals: "published" }, "sections.blockType": { equals: "tierPage" } },
    pagination: false,
    depth: 1,
    select: { slug: true, sections: true },
  });
  return docs
    .flatMap((d) => {
      const t = d.sections?.find((s) => s.blockType === "tierPage");
      if (!t || t.blockType !== "tierPage" || !d.slug) return [];
      return [{ path: `/${d.slug}/`, name: t.name, tagline: t.tagline ?? "", total: t.price + (t.vanAllowance ?? 0), photo: typeof t.heroPhoto === "object" ? t.heroPhoto : null }];
    })
    .sort((a, b) => a.total - b.total);
}

/* The same list for the header, which every page renders. Read once and kept
   until any page is saved (collections/revalidate.ts clears the tag, which
   also rebuilds every page that showed it). Fetched
   per page, the build's ~200 pages asked all at once and Postgres ran out of
   memory, so callers that arrive while a read is running share it. */
export const TIER_LINKS_TAG = "tier-links";
const tierLinksCache = unstable_cache(listTierLinks, [TIER_LINKS_TAG], { tags: [TIER_LINKS_TAG] });
let tierLinksRead: Promise<TierLink[]> | null = null;
export const cachedTierLinks = () => (tierLinksRead ??= tierLinksCache().finally(() => (tierLinksRead = null)));

/* Contact details and menus for the header and footer, from Settings in the
   admin. Cached and shared like the tier links above, for the same reason;
   saving either one clears the tag (rebuildAll in collections/revalidate.ts).
   If the database cannot be read, the hand-coded defaults stand in, so the
   header and footer never go missing. */
export type SiteChrome = { site: SiteInfo; menus: Menus };
async function readSiteChrome(): Promise<SiteChrome> {
  try {
    const payload = await cms();
    const [s, m] = await Promise.all([
      payload.findGlobal({ slug: "site-settings", depth: 0 }),
      payload.findGlobal({ slug: "menus", depth: 0 }),
    ]);
    const or = <T,>(v: T | null | undefined, d: T) => (v == null || (Array.isArray(v) && !v.length) || v === "" ? d : v);
    return {
      site: {
        salesPhone: or(s.salesPhone, SITE_DEFAULTS.salesPhone),
        servicePhone: or(s.servicePhone, SITE_DEFAULTS.servicePhone),
        email: or(s.email, SITE_DEFAULTS.email),
        address1: or(s.address1, SITE_DEFAULTS.address1),
        address2: or(s.address2, SITE_DEFAULTS.address2),
        mapUrl: or(s.mapUrl, SITE_DEFAULTS.mapUrl),
        socials: or(s.socials, SITE_DEFAULTS.socials),
      },
      menus: { main: or(m.main, MENU_DEFAULTS.main), mobile: or(m.mobile, MENU_DEFAULTS.mobile), footer: or(m.footer, MENU_DEFAULTS.footer) as Menus["footer"] },
    };
  } catch {
    return { site: SITE_DEFAULTS, menus: MENU_DEFAULTS };
  }
}
export const SITE_CHROME_TAG = "site-chrome";
const siteChromeCache = unstable_cache(readSiteChrome, [SITE_CHROME_TAG], { tags: [SITE_CHROME_TAG] });
let siteChromeRead: Promise<SiteChrome> | null = null;
export const cachedSiteChrome = () => (siteChromeRead ??= siteChromeCache().finally(() => (siteChromeRead = null)));

/* The words a visitor can read in a page's sections or an article: the values
   of these fields only, so form ids, link targets and settings stay out. */
const READABLE = new Set(["text", "heading", "title", "eyebrow", "intro", "introHeading", "subheading", "cardsHeading", "chassisLine", "kicker", "tagline", "name", "summary", "description", "question", "label", "value", "items", "caption"]);
function readable(v: unknown, key = ""): string {
  if (typeof v === "string") return READABLE.has(key) ? v : "";
  if (Array.isArray(v)) return v.map((x) => readable(x, key)).join(" ");
  if (v && typeof v === "object") return Object.entries(v).map(([k, x]) => readable(x, k)).join(" ");
  return "";
}

/* Found by name only: legal text mentions "phone" and "warranty" too, and would
   crowd out the page the visitor wants. */
const LEGAL = new Set(["privacy-policy", "terms-conditions", "ccpa"]);
/* Words visitors use that these pages show some other way (a phone link, a map). */
const ALSO: Record<string, string> = {
  "contact-us": "phone call text email address location directions map hours visit appointment",
  "work-at-papago-vans": "jobs hiring employment",
};

/* Everything the header search can find: public pages (not those ticked "Hide
   from Google"), builds with a photo, and guides. */
export async function listSearchEntries(): Promise<SearchEntry[]> {
  const payload = await cms();
  const published = { _status: { equals: "published" as const } };
  const [cards, builds, pages, posts] = await Promise.all([
    listProjectCards(),
    payload.find({ collection: "builds", where: published, pagination: false, depth: 0, select: { description: true } }),
    payload.find({ collection: "pages", where: { ...published, hideFromSearch: { not_equals: true } }, pagination: false, depth: 0, select: { slug: true, title: true, heading: true, intro: true, sections: true, seoDescription: true } }),
    payload.find({ collection: "posts", where: published, sort: "-publishedDate", pagination: false, depth: 0, select: { slug: true, title: true, summary: true, body: true } }),
  ]);
  const text = new Map(builds.docs.map((b) => [b.id, readable(b.description)]));
  const entry = (e: Omit<SearchEntry, "words">, body: string): SearchEntry => {
    const seen = new Set([...toWords(e.title), ...toWords(e.summary)]);
    return { ...e, words: [...new Set(toWords(`${body} ${e.url}`))].filter((w) => !seen.has(w)).join(" ") };
  };
  return [
    ...pages.docs.flatMap((p) =>
      p.slug && p.slug !== "home"
        ? [entry(
            // Staff call the FAQ page "Questions"; visitors look for its heading.
            { title: p.slug === "faq" && p.heading ? p.heading : p.title, url: `/${p.slug}/`, kind: "Page", summary: p.seoDescription ?? "" },
            LEGAL.has(p.slug) ? "" : `${p.heading ?? ""} ${p.intro ?? ""} ${ALSO[p.slug] ?? ""} ${readable(p.sections)}`,
          )]
        : [],
    ),
    ...cards.map((c) => entry({ title: c.title, url: c.path, kind: "Van Build", summary: c.summary, photo: c.photo.sizes?.thumb?.url ?? undefined }, text.get(c.id) ?? "")),
    ...posts.docs.flatMap((p) => (p.slug ? [entry({ title: p.title, url: `/blog/${p.slug}/`, kind: "Guide", summary: p.summary }, readable(p.body))] : [])),
  ];
}
