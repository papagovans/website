/* Link previews and the canonical address, for every page (owner 2026-10-28).
   Next replaces a parent's openGraph wholesale rather than merging it, so each
   page builds its whole set here instead of leaning on the layout. The
   canonical is the bare path, so ?fbclid=, ?utm_ and ?van= variants all point
   Google back at the one page. */
import type { Metadata } from "next";
import type { Media } from "@/payload-types";

export const DEFAULT_TITLE = "Arizona Campervan Conversions | Custom Vans by Papago";
export const DEFAULT_DESCRIPTION =
  "Rugged, high-performance camper van conversions on the Mercedes-Benz Sprinter, Ford Transit and Ram ProMaster, built by hand in Mesa, Arizona.";
export const DEFAULT_SHARE_IMAGE = "/home/Northrop-Sprinter-144-Final-Pics-30-Large.jpeg";

/* The first photo anywhere in a page's content, for pages that have no
   single hero field: tier pages, About, the rest of the CMS pages. */
export function firstPhoto(v: unknown): Media | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Media;
  if (typeof m.url === "string" && m.mimeType?.startsWith("image/")) return m;
  for (const x of Object.values(v)) {
    const hit = firstPhoto(x);
    if (hit) return hit;
  }
  return null;
}

/* Google shows about 155 characters of a description and cuts the rest
   mid-word, and audit tools flag anything longer. Long summaries (build
   write-ups, imported posts) end at the last full sentence that fits, or at
   a word with an ellipsis. The page itself still shows the whole summary. */
export const DESCRIPTION_MAX = 155;
export function clampDescription(s: string | null | undefined): string | undefined {
  const t = s?.replace(/\s+/g, " ").trim();
  if (!t) return undefined;
  if (t.length <= DESCRIPTION_MAX) return t;
  const cut = t.slice(0, DESCRIPTION_MAX);
  const sentence = cut.match(/^.*[.!?](?=\s)/)?.[0];
  if (sentence && sentence.length >= 70) return sentence;
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:–-]+$/, "") + "…";
}

/* Blog posts are articles to Google and to link previews. */
export type ArticleDates = { published: string; modified?: string | null };

export function seo(path: string, title: string, desc: string | null | undefined, photo?: Media | null, article?: ArticleDates): Metadata {
  const description = clampDescription(desc);
  const image = photo?.sizes?.large?.url ?? photo?.url ?? DEFAULT_SHARE_IMAGE;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...(article
        ? { type: "article" as const, publishedTime: article.published, modifiedTime: article.modified ?? undefined, authors: ["Papago Vans"] }
        : { type: "website" as const }),
      siteName: "Papago Vans",
      url: path,
      title,
      description,
      images: [{ url: image, alt: photo?.alt ?? "A Papago Vans camper van conversion" }],
    },
    twitter: { card: "summary_large_image" },
  };
}
