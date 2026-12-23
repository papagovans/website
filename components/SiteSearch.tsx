"use client";
/* Search, in the header of every page (owner 2026-12-23). A native <dialog>
   brings Escape-to-close, the focus trap and focus return free, like the photo
   viewer. The list it searches is fetched once, when someone reaches for the
   button, so pages load exactly as fast as before. Enter opens the top result;
   the arrow keys step through the rest. */
import { useMemo, useRef, useState } from "react";
import { prepare, search, type SearchEntry } from "@/lib/search";

const TRY = ["Sprinter", "ProMaster", "Ford Transit", "El Capitan", "Shower", "Financing"];

let request: Promise<SearchEntry[]> | null = null;
const load = () =>
  (request ??= fetch("/api/search-index/")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .catch((e) => {
      request = null; // so the next try asks again
      throw e;
    }));

const Glass = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </svg>
);

export function SiteSearch() {
  const dlg = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");

  const index = useMemo(() => prepare(entries ?? []), [entries]);
  const { results, corrected } = useMemo(() => search(index, q), [index, q]);
  const typed = q.trim().length > 1;

  const open = () => {
    dlg.current?.showModal();
    input.current?.select();
    setFailed(false);
    load().then(setEntries, () => setFailed(true));
  };
  const suggest = (word: string) => {
    setQ(word);
    input.current?.focus();
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const stops = [input.current, ...(dlg.current?.querySelectorAll<HTMLElement>(".search-hit") ?? [])];
    const to = stops.indexOf(document.activeElement as HTMLInputElement) + (e.key === "ArrowDown" ? 1 : -1);
    e.preventDefault();
    stops[Math.max(0, Math.min(to, stops.length - 1))]?.focus();
  };

  let status = "";
  if (failed) status = "Search is not loading right now.";
  else if (typed && !entries) status = "Searching...";
  else if (typed && !results.length) status = `Nothing found for "${q.trim()}".`;
  else if (typed) status = `${results.length} ${results.length === 1 ? "result" : "results"}${corrected ? ` for "${corrected}"` : ""}`;

  return (
    <>
      <button type="button" className="search-btn" aria-label="Search the site" aria-haspopup="dialog" onPointerEnter={() => load().catch(() => {})} onClick={open}>
        <Glass />
      </button>
      <dialog ref={dlg} className="search-dlg" aria-label="Search the site" onClick={(e) => e.target === e.currentTarget && dlg.current?.close()} onKeyDown={onKeyDown}>
        <div className="search-card">
          <form
            className="search-bar"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (results[0]) window.location.assign(results[0].url);
            }}
          >
            <Glass />
            <input
              ref={input}
              type="text" // not "search": there, Escape clears the text before it closes the panel
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search vans, models, features"
              aria-label="Search vans, models, features and pages"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              autoFocus
            />
            <button type="button" className="search-close" aria-label="Close search" onClick={() => dlg.current?.close()}>&times;</button>
          </form>

          <p className="search-status" role="status">{status}</p>

          {typed && results.length > 0 ? (
            <ul className="search-hits">
              {results.map((r) => (
                <li key={r.url}>
                  <a href={r.url} className="search-hit">
                    {r.photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.photo} alt="" width={96} height={64} loading="lazy" decoding="async" />
                    )}
                    <span className="search-hit-text">
                      <span className="search-hit-title">{r.title}</span>
                      {r.summary && <span className="search-hit-line">{r.summary}</span>}
                    </span>
                    <span className="search-hit-kind">{r.kind}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="search-help">
              {!failed && (
                <>
                  <p>Try one of these</p>
                  <div className="search-try">
                    {TRY.map((w) => (
                      <button type="button" key={w} onClick={() => suggest(w)}>{w}</button>
                    ))}
                  </div>
                </>
              )}
              <p className="search-more">
                Or go straight to <a href="/van-life-build-gallery/">every van we have built</a> or <a href="/contact-us/">ask us</a>.
              </p>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
