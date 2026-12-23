import type { Metadata } from "next";
import { inter, prompt } from "@/lib/fonts";
import "./globals.css";
import { HubSpotForm, NEWSLETTER_FORM_ID } from "@/components/HubSpotForm";
import { LoadedFlag } from "@/components/LoadedFlag";
import { ScrolledFlag } from "@/components/ScrolledFlag";
import { GtmBody, GtmHead, Tracking } from "@/components/Tracking";
import { MobileMenu } from "@/components/MobileMenu";
import { MainNav } from "@/components/MainNav";
import { HeaderSocial } from "@/components/HeaderSocial";
import { SiteSearch } from "@/components/SiteSearch";
import { cachedSiteChrome, cachedTierLinks } from "@/lib/content";
import type { Media } from "@/payload-types";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, seo } from "@/lib/seo";
import { CONTACT_FORM_URL, BUILD_LINK, SITE_URL, SOCIAL_MARKS, tel } from "@/lib/site";

/*
 * Shared shell, ported from the Astro mockup at go.papagovans.com/home.
 *
 * Header, newsletter band and footer live here so a second page cannot drift
 * from the first. Search engines may index papagovans.com only: every other
 * host (stage, previews) gets a noindex response header from next.config.ts.
 * No robots tag here, or the live site would carry it too.
 *
 * Footer links are still href="#": those pages are not built yet. The header
 * nav points at the only two doors the site has, the configurator and the
 * gallery, because lead capture is the configurator and Calendly, nothing else.
 * Footer links become real routes as pages
 * land. Content moves into Payload once there is something worth editing.
 */

/* The header phone is the sales line, the same number the live site has
   published for years. It and the booking link both come from lib/site. */

/* Footer columns, the header and phone menus, and the contact details all
   come from /admin > Settings (lib/content.ts cachedSiteChrome). The Build
   link is not stored there: it follows BUILDER_LIVE in lib/site.ts, so it is
   added here, first in each menu and first in the footer's Explore column. */
const buildLink = { label: BUILD_LINK.text, url: BUILD_LINK.href };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...seo("/", DEFAULT_TITLE, DEFAULT_DESCRIPTION),
  /* A page that sets no canonical of its own (the 404) must not claim to be the home page. */
  alternates: undefined,
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  /* For the Build Tiers menu panel: every tier with its photo and price.
     The header ships on every page, so each photo carries only the two small
     cuts the panel shows, not the whole Media record. */
  const { site, menus } = await cachedSiteChrome();
  const footerCols = menus.footer.map((c) => ({
    h: c.heading,
    links: /^explore$/i.test(c.heading) ? [buildLink, ...c.links] : c.links,
  }));
  const tiers = (await cachedTierLinks()).map((t) => {
    const p = t.photo;
    const cut = (k: "thumb" | "card" | "thumbAvif" | "cardAvif") => p?.sizes?.[k] && { url: p.sizes[k].url, width: p.sizes[k].width };
    return { ...t, photo: p && ({ url: p.url, width: p.width, height: p.height, alt: p.alt, sizes: { thumb: cut("thumb"), card: cut("card"), thumbAvif: cut("thumbAvif"), cardAvif: cut("cardAvif") } } as unknown as Media) };
  });
  return (
    <html lang="en" className={`${inter.variable} ${prompt.variable}`}>
      <head>
        <GtmHead />
      </head>
      <body>
        <GtmBody />
        <LoadedFlag />
        <ScrolledFlag />
        <Tracking />
        {/* Who and where the business is, on every page. It used to sit on
            Contact alone; now that Contact is a CMS page, the layout owns it. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "AutomotiveBusiness",
              name: "Papago Vans",
              // Owner 2026-10-20 (AI search): who we are, where, what it costs
              // and where else we live online. Prices are the published ones.
              url: SITE_URL,
              logo: `${SITE_URL}/home/Group-278.svg`,
              description: "Custom camper van conversions on the Mercedes-Benz Sprinter, Ford Transit and Ram ProMaster, built by hand in our own shop in Mesa, Arizona. RVIA certified, veteran owned.",
              priceRange: "$144,295 to $350,000, van included",
              areaServed: ["Arizona", "United States"],
              sameAs: site.socials.map((x) => x.url),
              telephone: `+1${site.salesPhone.replace(/\D/g, "")}`,
              email: site.email,
              address: {
                "@type": "PostalAddress",
                streetAddress: site.address1,
                addressLocality: "Mesa",
                addressRegion: "AZ",
                postalCode: "85201",
                addressCountry: "US",
              },
            }),
          }}
        />
        <header className="site-header">
          <div className="wrap header-inner">
            <a href="/" className="logo" aria-label="Papago Vans home">
              <img src="/home/Group-278.svg" alt="Papago Vans" width="174" height="27" />
            </a>
            <MainNav tiers={tiers} items={menus.main} />
            <div className="header-actions">
              <SiteSearch />
              <HeaderSocial socials={site.socials} />
              <a
                href={CONTACT_FORM_URL}
                className="btn btn-expert btn-sm"
              >
                Talk To An Expert <span className="arw">&#8853;</span>
              </a>
              <a href={tel(site.salesPhone)} className="btn btn-outline btn-sm hide-sm">
                {site.salesPhone}
              </a>
              <MobileMenu
                links={[
                  { label: BUILD_LINK.text, href: BUILD_LINK.href, external: BUILD_LINK.external },
                  ...menus.mobile.map((l) => ({ label: l.label, href: l.url, external: /^https?:/.test(l.url) })),
                ]}
                phones={[
                  { label: "Sales & Service", number: site.salesPhone, href: tel(site.salesPhone) },
                ]}
                cta={{ label: "Talk To An Expert", href: CONTACT_FORM_URL, external: false }}
              />
            </div>
          </div>
        </header>

        {children}

        <section className="keep-in-touch">
          <div className="wrap kit-inner">
            <p className="kit-eyebrow">Newsletter</p>
            <h2>Let&rsquo;s Keep In Touch</h2>
            <p>Stay informed about our latest sale offers, upgrades and models.</p>
            <div className="kit-form"><HubSpotForm formId={NEWSLETTER_FORM_ID} name="newsletter" card="none" /></div>
          </div>
        </section>

        <footer className="site-footer">
          <img className="footer-art" src="/home/Frame-66.svg" width="1919" height="931" alt="" aria-hidden="true" loading="lazy" decoding="async" />
          <div className="wrap footer-inner">
            <div className="footer-cols">
              {footerCols.map((c) => (
                <div className="footer-col" key={c.h}>
                  <h2>{c.h}</h2>
                  <ul>
                    {c.links.map(({ label, url: href }) => (
                      <li key={label + href}>
                        <a
                          href={href}
                          target={href.startsWith("http") ? "_blank" : undefined}
                          rel={href.startsWith("http") ? "noopener" : undefined}
                        >
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="footer-col footer-contact">
                <h2>Papago Vans</h2>
                <ul>
                  <li><a href={site.mapUrl} target="_blank" rel="noopener">{site.address1}<br />{site.address2}</a></li>
                  <li><a href={tel(site.salesPhone)}>Sales &amp; Service {site.salesPhone}</a></li>
                  <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
                </ul>
                <ul className="footer-policies">
                  <li><a href="/terms-conditions/">Terms &amp; Conditions</a></li>
                  <li><a href="/privacy-policy/">Privacy Policy</a></li>
                  <li><a href="/ccpa/">CCPA</a></li>
                </ul>
              </div>
            </div>
            <div className="footer-bottom">
              <img src="/home/Group-21-1.svg" alt="Papago Vans" width="120" height="72" loading="lazy" decoding="async" />
              <p className="copyright">&copy; 2026 Papago Vans. All rights reserved</p>
              <div className="social">
                {site.socials.map(({ name, url }) => (
                  <a href={url} target="_blank" rel="noopener" aria-label={name} key={name + url}>
                    <span aria-hidden="true">{SOCIAL_MARKS[name] ?? name[0].toLowerCase()}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
