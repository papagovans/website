/* Site-wide settings, the WordPress "Settings" and "Menus" screens: contact
   details and every menu, edited in /admin under Settings. Defaults are what
   was hand-coded before (lib/site.ts), so the site looks the same until
   someone changes something. */
import type { Field, GlobalConfig } from "payload";

import { canEdit, signedIn } from "./access";
import { rebuildAll } from "./revalidate";
import { MENU_DEFAULTS, SITE_DEFAULTS } from "../lib/site";

const rowLabel = { components: { RowLabel: "/components/admin/RowLabel#RowLabel" } };
const access = { read: signedIn, update: canEdit };
// Header and footer show on every page, so a save rebuilds them all.
const hooks = { afterChange: [rebuildAll] };

const URL_HELP = 'A page on this site, like "/faq/", or a full address starting with https:// (opens in a new tab).';
const linkFields = (withLine = false): Field[] => [
  {
    type: "row",
    fields: [
      { name: "label", type: "text", required: true, admin: { width: "40%" } },
      { name: "url", label: "Link", type: "text", required: true, admin: { width: "60%", description: URL_HELP } },
    ],
  },
  ...(withLine ? [{ name: "line", label: "One line under it", type: "text", admin: { description: "Optional. Shown in the dropdown panel." } } as Field] : []),
];

export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Site Settings",
  admin: {
    group: "Settings",
    description: "Contact details shown in the header, the footer, Google's business listing and every phone or email button on the site.",
  },
  access,
  hooks,
  fields: [
    {
      type: "row",
      fields: [
        { name: "salesPhone", label: "Sales phone", type: "text", required: true, defaultValue: SITE_DEFAULTS.salesPhone, admin: { width: "50%", description: 'Written the way it should show, e.g. "(480) 761-7175".' } },
        { name: "servicePhone", label: "Service phone", type: "text", required: true, defaultValue: SITE_DEFAULTS.servicePhone, admin: { width: "50%", description: "The same as sales today. Change it here if service gets its own line." } },
      ],
    },
    { name: "email", type: "email", required: true, defaultValue: SITE_DEFAULTS.email },
    {
      type: "row",
      fields: [
        { name: "address1", label: "Street address", type: "text", required: true, defaultValue: SITE_DEFAULTS.address1, admin: { width: "50%" } },
        { name: "address2", label: "City, state, ZIP", type: "text", required: true, defaultValue: SITE_DEFAULTS.address2, admin: { width: "50%" } },
      ],
    },
    { name: "mapUrl", label: "Map link", type: "text", required: true, defaultValue: SITE_DEFAULTS.mapUrl, admin: { description: "Where the address goes when someone taps it. A Google Maps link." } },
    {
      name: "socials",
      label: "Social profiles",
      type: "array",
      defaultValue: SITE_DEFAULTS.socials,
      admin: { description: "Shown in the footer. Facebook, Instagram and TikTok also show in the header.", ...rowLabel },
      fields: [
        {
          type: "row",
          fields: [
            { name: "name", label: "Network", type: "select", required: true, options: ["Facebook", "Instagram", "TikTok", "YouTube"], admin: { width: "30%" } },
            { name: "url", label: "Profile link", type: "text", required: true, admin: { width: "70%" } },
          ],
        },
      ],
    },
  ],
};

export const Menus: GlobalConfig = {
  slug: "menus",
  label: "Menus",
  admin: {
    group: "Settings",
    description:
      "Every menu on the site. Drag rows to reorder. The Build Tiers menu fills itself from the tier pages, so it is not here; it is always first in the header, first on the phone menu and first in the footer's Explore column.",
  },
  access,
  hooks,
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Header",
          fields: [
            {
              name: "main",
              label: "Header menu",
              type: "array",
              defaultValue: MENU_DEFAULTS.main,
              admin: { description: "The links across the top on a computer, after Build Tiers.", ...rowLabel },
              fields: [
                ...linkFields(),
                {
                  name: "dropdown",
                  label: "Dropdown links",
                  type: "array",
                  admin: { description: "Optional. Add links here and this item opens a panel on hover, like About.", initCollapsed: true, ...rowLabel },
                  fields: linkFields(true),
                },
              ],
            },
          ],
        },
        {
          label: "Phone",
          fields: [
            {
              name: "mobile",
              label: "Phone menu",
              type: "array",
              defaultValue: MENU_DEFAULTS.mobile,
              admin: { description: "The full-screen menu on phones and small tablets.", ...rowLabel },
              fields: linkFields(),
            },
          ],
        },
        {
          label: "Footer",
          fields: [
            {
              name: "footer",
              label: "Footer columns",
              type: "array",
              defaultValue: MENU_DEFAULTS.footer,
              admin: { description: "The link columns at the bottom of every page. Contact details come from Site Settings.", ...rowLabel },
              fields: [
                { name: "heading", type: "text", required: true },
                { name: "links", type: "array", admin: { initCollapsed: true, ...rowLabel }, fields: linkFields() },
              ],
            },
          ],
        },
      ],
    },
  ],
};
