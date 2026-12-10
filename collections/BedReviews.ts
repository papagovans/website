import type { CollectionConfig } from "payload";

import { canEdit, signedIn } from "./access";

/* Stakeholder sign-off on the bed layouts at /beds/ (owner 2026-12-10).
   Anyone with the link can submit, one row per layout per reviewer; only
   signed-in staff can read them. The page is noindex and unlinked.
   ponytail: no spam check, add a honeypot if junk shows up. */
export const BedReviews: CollectionConfig = {
  slug: "bed-reviews",
  labels: { singular: "Bed Layout Review", plural: "Bed Layout Reviews" },
  admin: {
    group: "Content",
    useAsTitle: "reviewer",
    defaultColumns: ["layout", "reviewer", "approved", "ideas", "createdAt"],
    description: "Answers from papagovans.com/beds/. One row per layout per person.",
  },
  access: { read: signedIn, create: () => true, update: canEdit, delete: canEdit },
  fields: [
    { name: "reviewer", type: "text", required: true, maxLength: 120 },
    { name: "layout", type: "text", required: true, maxLength: 120 },
    { name: "approved", label: "Approved as is", type: "checkbox", defaultValue: false },
    { name: "ideas", type: "textarea", maxLength: 5000 },
  ],
};
