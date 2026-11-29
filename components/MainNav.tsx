/* The desktop nav (owner 2026-10-27, after geotrekvans.com). Build Tiers and
   About open wide panels: every tier as a photo card with its van-included
   price, and About's pages each with one line on what is there. Panels open
   on hover or keyboard focus, in CSS; the top-level links still go to their
   pages. */
import { Photo } from "@/components/Photo";
import type { Media } from "@/payload-types";
import { BUILD_LINK, QUIZ_PATH, type MenuItem } from "@/lib/site";

export type NavTier = { path: string; name: string; tagline: string; total: number; photo: Media | null };

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const ext = BUILD_LINK.external ? { target: "_blank", rel: "noopener" } : {};

/* Off-site links open in a new tab. */
const out = (url: string) => (/^https?:/.test(url) ? { target: "_blank", rel: "noopener" } : {});

export function MainNav({ tiers, items }: { tiers: NavTier[]; items: MenuItem[] }) {
  const caret = <span className="nav-caret" aria-hidden="true">&#9662;</span>;

  return (
    <nav className="main-nav" aria-label="Main">
      {tiers.length ? (
        <div className="nav-drop is-mega">
          <a href={BUILD_LINK.href} aria-haspopup="true" {...ext}>{BUILD_LINK.text} {caret}</a>
          <div className="mega">
            <div className="mega-card">
              <div className="mega-tiers">
                {tiers.map((t) => (
                  <a key={t.path} href={t.path} className="mega-tier">
                    <Photo m={t.photo} sizes="300px" max="card" className="mega-tier-img" alt="" />
                    <span className="mega-tier-text">
                      <span className="mega-tier-name">{t.name}</span>
                      {t.tagline && <span className="mega-tier-tag">{t.tagline}</span>}
                      <span className="mega-tier-price">From {usd(t.total)}, van included</span>
                    </span>
                    <span className="mega-tier-go">Explore &rarr;</span>
                  </a>
                ))}
              </div>
              <div className="mega-strip">
                <a href={QUIZ_PATH} className="btn btn-gold btn-sm">Which Build Fits You? <span className="arw">&#8853;</span></a>
                <span className="mega-strip-links">
                  <a href="/van-conversion-build-tiers/">Compare Tiers</a>
                  <a href="/bespoke/">Bespoke Builds</a>
                  <a href="/financing/">Financing</a>
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <a href={BUILD_LINK.href} {...ext}>{BUILD_LINK.text}</a>
      )}
      {/* The rest comes from /admin > Settings > Menus. */}
      {items.map((item) =>
        item.dropdown?.length ? (
          <div className="nav-drop is-mega" key={item.label}>
            <a href={item.url} aria-haspopup="true" {...out(item.url)}>{item.label} {caret}</a>
            <div className="mega">
              <div className="mega-card mega-about">
                {item.dropdown.map((l) => (
                  <a key={l.label + l.url} href={l.url} className="mega-link" {...out(l.url)}>
                    <span className="mega-link-name">{l.label}</span>
                    {l.line && <span className="mega-link-line">{l.line}</span>}
                  </a>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <a key={item.label} href={item.url} {...out(item.url)}>{item.label}</a>
        ),
      )}
    </nav>
  );
}
