/*
 * Facts about the business that more than one page needs.
 *
 * Phone numbers, the address and the email are what papagovans.com publishes
 * today, confirmed against its live Contact page rather than copied from the
 * staging build, which carries a single number Ivio introduced and which does
 * not appear anywhere on the live site. If the sales line has genuinely moved,
 * change it here and every page follows.
 */
export const SALES_PHONE = "(480) 761-7175";
/* One number for sales and service since 2026-10-08 (owner); the old service
   line was (520) 666-4283. Kept as its own name so "Service phone" buttons in
   the CMS keep working, and can split again with one edit. */
export const SERVICE_PHONE = SALES_PHONE;
export const EMAIL = "info@papagovans.com";
export const ADDRESS_LINE1 = "751 N Country Club Dr";
export const ADDRESS_LINE2 = "Mesa, AZ 85201";
export const MAP_URL =
  "https://maps.google.com/?q=751+N+Country+Club+Dr,+Mesa,+AZ+85201";
/* Client Advisor round-robin scheduling page (Rachel + Lexys, 2026-12-08). Opens
   straight to times, no email step (owner 2026-12-23). Was Rachel's own page. The first call is with a Client Advisor so
   they qualify every lead before the Director of Client Experience books them (sales
   manager, 2026-10-29). Bookings land on the contact in HubSpot. */
export const CALENDAR_URL = "https://meetings.hubspot.com/rachel-handzlik-click-here-to-access-my-calendar/client-advisor";
/* Owner 2026-12-28: one pick decides both the calendar and the lead's owner.
   Keys are the values of HubSpot's hidden "assigned_advisor" field, which the
   workflow "LP Form - SDR Round Robin" reads. Landing pages carry a copy
   (papagovans-web thank-you.astro): change both. */
export const ADVISOR_CALENDARS: Record<string, string> = {
  rachel: "https://meetings.hubspot.com/rachel-handzlik/click-here-to-access-my-calendar",
  lexys: "https://meetings.hubspot.com/lexys/scheduling-page",
  jeremy: "https://meetings.hubspot.com/jeremy-piccirillo", // open deals only, never in the rotation
};
export const ROTATION = ["rachel", "lexys"];
/* Every "talk to us" button lands here first: the All Purpose form asks where
   they are in their van journey. Everyone who finishes gets CALENDAR_URL;
   researchers get answers under it (HubSpotForm.tsx, 2026-12-23). */
export const CONTACT_FORM_URL = "/contact-us/#contact-form";
/* The "Which Build Fits You?" quiz page. Question one is also asked on the
   home page (Quiz Starter): ?van=<key> on the quiz page ticks the answer. The
   value must be HubSpot's stored value for van_options. */
export const QUIZ_FORM_ID = "d85f2b90-5a81-49c9-8972-a55b714287fe"; // HubSpot "2026 - Which Build Fits You", owner 2026-10-05
export const QUIZ_PATH = "/which-build-fits-you/";
export const QUIZ_VANS: [key: string, label: string, value: string][] = [
  ["sprinter", "Mercedes Sprinter", "Mercedes Sprinter"],
  ["transit", "Ford Transit", "Ford Transit"],
  ["promaster", "Ram ProMaster", "RAM Promaster"],
  ["unsure", "Not sure yet", "I'm Not Sure Yet!"],
];
/* The live site. Search engines may crawl only these hosts (app/robots.ts,
   next.config.ts); every other host, staging included, is noindex. */
export const SITE_URL = "https://papagovans.com";
export const LIVE_HOSTS = ["papagovans.com", "www.papagovans.com"];
export const BUILD_APP = "https://build.papagovans.com";
/* The builder is paused (owner, 2026-10-01) while its new pricing waits. Off,
   every "Build Your Van" link on the site, menus and CMS buttons alike, goes
   to the build tiers page instead. Set true and they all go back at once. */
export const BUILDER_LIVE = false;
export const BUILD_LINK = BUILDER_LIVE
  ? { href: BUILD_APP, text: "Build Your Van", external: true }
  : { href: "/van-conversion-build-tiers/", text: "Build Tiers", external: false };

/** Digits only, for tel: links. */
export const tel = (n: string) => `tel:+1${n.replace(/\D/g, "")}`;

/* Real profiles, read off the live site's footer. The rebuild shipped four
   placeholder letters pointing at "#". */
export const SOCIALS: [string, string, string][] = [
  ["Facebook", "f", "https://www.facebook.com/Papagovans/"],
  ["Instagram", "ig", "https://www.instagram.com/papagovans/"],
  ["TikTok", "tt", "https://www.tiktok.com/@papagovans"],
  ["YouTube", "yt", "https://www.youtube.com/@papagovans"],
];

/* Contact details as staff edit them in /admin > Settings > Site Settings.
   The constants above are the defaults: what the admin form starts with, and
   what the site falls back to if the database cannot be read. */
export type SiteInfo = {
  salesPhone: string;
  servicePhone: string;
  email: string;
  address1: string;
  address2: string;
  mapUrl: string;
  socials: { name: string; url: string }[];
};
export const SITE_DEFAULTS: SiteInfo = {
  salesPhone: SALES_PHONE,
  servicePhone: SERVICE_PHONE,
  email: EMAIL,
  address1: ADDRESS_LINE1,
  address2: ADDRESS_LINE2,
  mapUrl: MAP_URL,
  socials: SOCIALS.map(([name, , url]) => ({ name, url })),
};
/* The footer's short marks, by network. */
export const SOCIAL_MARKS: Record<string, string> = Object.fromEntries(SOCIALS.map(([name, mark]) => [name, mark]));

/* Where a CMS button or highlighted line can point. Staff pick one by name
   instead of typing a phone number or calendar link, so a number changed in
   Site Settings changes on every page at once. */
export const destinationsFor = (s: SiteInfo) => ({
  calendar: { label: "Book a call (contact form, then the Client Advisor's calendar)", href: CONTACT_FORM_URL, text: "Schedule A Call", external: false },
  sales: { label: "Sales phone", href: tel(s.salesPhone), text: s.salesPhone, external: false },
  service: { label: "Service phone", href: tel(s.servicePhone), text: s.servicePhone, external: false },
  email: { label: "Email", href: `mailto:${s.email}`, text: s.email, external: false },
  map: { label: "Shop address (map)", href: s.mapUrl, text: `${s.address1}, ${s.address2}`, external: true },
  builder: { label: BUILDER_LIVE ? "Van builder" : "Van builder (paused, goes to Build Tiers)", ...BUILD_LINK },
});
export const DESTINATIONS = destinationsFor(SITE_DEFAULTS);
export type Destination = keyof typeof DESTINATIONS;

/* The menus as staff edit them in /admin > Settings > Menus. These are the
   defaults, the menus exactly as they were hand-coded. The Build Tiers panel
   is not in here: it lists the tier pages by itself. */
export type MenuLink = { label: string; url: string; line?: string | null };
export type MenuItem = { label: string; url: string; dropdown?: MenuLink[] | null };
export type Menus = { main: MenuItem[]; mobile: MenuLink[]; footer: { heading: string; links: MenuLink[] }[] };
export const MENU_DEFAULTS: Menus = {
  main: [
    { label: "Recent Builds", url: "/van-life-build-gallery/" },
    {
      label: "About",
      url: "/about-us/",
      dropdown: [
        { label: "About Us", url: "/about-us/", line: "Veteran owned, one shop in Mesa" },
        { label: "Our Process", url: "/our-process/", line: "Ten steps from first call to keys" },
        { label: "Our Team", url: "/about-us/#our-team", line: "The people who build your van" },
        { label: "Service Department", url: "/service-department/", line: "Repairs and upgrades on any van" },
        { label: "FAQ", url: "/faq/", line: "Cost, power, bathrooms, timelines" },
        { label: "Guides", url: "/blog/", line: "Van life and build advice" },
      ],
    },
    { label: "Contact", url: "/contact-us/" },
  ],
  mobile: [
    { label: "Recent Builds", url: "/van-life-build-gallery/" },
    { label: "Our Process", url: "/our-process/" },
    { label: "Bespoke Builds", url: "/bespoke/" },
    { label: "Service Department", url: "/service-department/" },
    { label: "Financing", url: "/financing/" },
    { label: "FAQ", url: "/faq/" },
    { label: "Guides", url: "/blog/" },
    { label: "About", url: "/about-us/" },
    { label: "Our Team", url: "/about-us/#our-team" },
    { label: "Contact", url: "/contact-us/" },
  ],
  footer: [
    { heading: "Campers", links: [
      { label: "El Capitan", url: "/el-capitan-luxury-van-build/" },
      { label: "Zion", url: "/zion/" },
      { label: "Olympus", url: "/olympus/" },
      { label: "McKinley", url: "/mckinley/" },
    ] },
    { heading: "Explore", links: [
      { label: "Build Gallery", url: "/van-life-build-gallery/" },
      { label: "Our Process", url: "/our-process/" },
      { label: "Bespoke Builds", url: "/bespoke/" },
      { label: "Blog", url: "/blog/" },
    ] },
    { heading: "Company", links: [
      { label: "About Us", url: "/about-us/" },
      { label: "Service Department", url: "/service-department/" },
      { label: "Owner Support", url: "https://help.papagovans.com/help" },
      { label: "Financing", url: "/financing/" },
      { label: "FAQ", url: "/faq/" },
      { label: "Careers", url: "/work-at-papago-vans/" },
      { label: "Contact Us", url: "/contact-us/" },
    ] },
    { heading: "Vans We Convert", links: [
      { label: "Mercedes Sprinter", url: "/mercedes-sprinter/" },
      { label: "Ram ProMaster", url: "/ram-promaster/" },
      { label: "Ford Transit", url: "/ford-transit/" },
    ] },
  ],
};
