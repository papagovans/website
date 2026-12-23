/*
 * Site search (owner 2026-12-23). The whole site is a few hundred entries, so
 * the browser gets one small list (/api/search-index/) the first time someone
 * opens the search box and matches against it as they type. No search service.
 *
 * No server imports here: the header, the index route and
 * scripts/check-search.ts all use this file.
 */
export type SearchEntry = {
  title: string;
  url: string;
  kind: "Van Build" | "Page" | "Guide";
  summary: string;
  /** Every other word on the page, once each, so a spec like "Starlink" finds the van. */
  words: string;
  photo?: string;
};

/* "Trailblazer's" is one word, "A/C" is "ac", "Pro Master" is "promaster". */
export const toWords = (s: string) =>
  s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f'\u2019]/g, "")
    .replace(/\ba\/c\b/g, "ac")
    .replace(/\bpro[\s-]master/g, "promaster")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const FILLER = new Set(["a", "an", "and", "the", "with", "in", "of", "for", "to", "on", "my"]);

type Prepared = { entry: SearchEntry; title: string[]; summary: string[]; body: string[] };
export const prepare = (entries: SearchEntry[]): Prepared[] =>
  entries.map((entry) => ({ entry, title: toWords(entry.title), summary: toWords(entry.summary), body: entry.words.split(" ") }));

/* How well one typed word fits one entry; 0 is no match. Words match from
   their start, so results appear while someone is still typing. One- and
   two-letter words must match whole inside the page text, or "ac" would find
   every acacia counter. */
function fit(p: Prepared, term: string): number {
  if (p.title.includes(term)) return 12;
  if (p.title.some((w) => w.startsWith(term))) return 8;
  const inText = (list: string[]) => (term.length < 3 ? list.includes(term) : list.some((w) => w.startsWith(term)));
  if (inText(p.summary)) return 4;
  if (inText(p.body)) return 1;
  return 0;
}
/* "showers" also finds "shower". */
const fitEither = (p: Prepared, term: string) =>
  fit(p, term) || (term.length > 3 && term.endsWith("s") ? fit(p, term.slice(0, -1)) : 0);

function match(index: Prepared[], terms: string[]) {
  const hits: { entry: SearchEntry; score: number }[] = [];
  for (const p of index) {
    const scores = terms.map((t) => fitEither(p, t));
    if (scores.includes(0)) continue;
    let score = scores.reduce((a, b) => a + b, 0);
    if (p.title.join(" ").startsWith(terms.join(" "))) score += 10;
    // "Sprinter" leads with the Sprinter page, then the vans built on one, then
    // pages that only mention it, like Careers.
    const best = Math.max(...scores);
    if (p.entry.kind === "Page" && best >= 8) score += 2;
    if (p.entry.kind === "Van Build" && best >= 4) score += 1;
    hits.push({ entry: p.entry, score });
  }
  // Equal scores keep the index's order: pages, then builds newest first, then guides.
  return hits.sort((a, b) => b.score - a.score).map((h) => h.entry);
}

/* Letters to change to turn one word into another, for typos. */
function edits(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/* The closest word the site actually uses, or the word itself. */
function respell(index: Prepared[], term: string) {
  if (term.length < 4 || index.some((p) => fitEither(p, term))) return term;
  let best = term;
  let least = term.length > 6 ? 3 : 2;
  for (const p of index)
    for (const w of [...p.title, ...p.summary, ...p.body]) {
      if (Math.abs(w.length - term.length) >= least) continue;
      const d = edits(term, w);
      if (d < least) [best, least] = [w, d];
    }
  return best;
}

/** `corrected` is set when nothing matched as typed and a respelling did. */
export function search(index: Prepared[], query: string): { results: SearchEntry[]; corrected?: string } {
  const all = toWords(query);
  const real = all.filter((w) => !FILLER.has(w));
  const terms = real.length ? real : all; // "the" on the way to "the snowbird"
  if (terms.join("").length < 2) return { results: [] };
  const results = match(index, terms);
  if (results.length) return { results };
  const fixed = terms.map((t) => respell(index, t));
  if (fixed.join(" ") === terms.join(" ")) return { results: [] };
  const second = match(index, fixed);
  return second.length ? { results: second, corrected: fixed.join(" ") } : { results: [] };
}
