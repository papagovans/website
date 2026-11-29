import type { MetadataRoute } from "next";
import { listPosts, listSearchableBuilds, listSearchablePages } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

/* Every published page (except those ticked "Hide from Google"), post and build, at the trailing-slash paths the site
   serves. Built from the CMS, so a page published in /admin is listed on the
   next request. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, posts, builds] = await Promise.all([listSearchablePages(), listPosts(), listSearchableBuilds()]);
  const newestPost = posts.reduce((a, p) => (p.updatedAt > a ? p.updatedAt : a), "");
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p.slug === "home" ? "/" : `/${p.slug}/`}`, lastModified: p.updatedAt })),
    { url: `${SITE_URL}/blog/`, ...(newestPost ? { lastModified: newestPost } : {}) },
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}/`, lastModified: p.updatedAt })),
    ...builds.map((b) => ({ url: `${SITE_URL}/projects/${b.slug}/`, lastModified: b.updatedAt })),
  ];
}
