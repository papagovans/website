import type { Metadata } from "next";
import { BedsForm } from "./BedsForm";

/* Internal review page for stakeholders (owner 2026-12-10). Unlinked,
   noindex, and left out of the sitemap, which only lists CMS content.
   Answers land in /admin > Bed Layout Reviews. */
export const metadata: Metadata = {
  title: "Bed Layouts for Review | Papago Vans",
  robots: { index: false, follow: false },
  alternates: undefined,
};

export default function BedsPage() {
  return <BedsForm />;
}
