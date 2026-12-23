/* Does the site search still find things?  npx tsx scripts/check-search.ts */
import assert from "node:assert/strict";
import { prepare, search, toWords, type SearchEntry } from "../lib/search";

const e = (title: string, kind: SearchEntry["kind"], summary = "", words = ""): SearchEntry => ({ title, kind, summary, words, url: `/${title}/` });
const index = prepare([
  e("Mercedes-Benz Sprinter", "Page"),
  e("Daniel Van Build", "Van Build", "A Mercedes Sprinter 4x4 with a shower", "acacia"),
  e("Trailblazer\u2019s Nook", "Van Build", "", "starlink"),
  e("Careers", "Page", "Build Sprinter and ProMaster vans"),
  e("Ferrell Van Build", "Van Build", "On a Ram ProMaster", "ac"),
]);
const titles = (q: string) => search(index, q).results.map((r) => r.title);

assert.deepEqual(titles("sprinter"), ["Mercedes-Benz Sprinter", "Daniel Van Build", "Careers"], "model page, its vans, then passing mentions");
assert.deepEqual(titles("dan"), ["Daniel Van Build"], "matches while typing");
assert.deepEqual(titles("trailblazers"), ["Trailblazer\u2019s Nook"], "apostrophes do not matter");
assert.deepEqual(titles("starlink"), ["Trailblazer\u2019s Nook"], "specs count");
assert.deepEqual(titles("Pro Master"), ["Ferrell Van Build", "Careers"]);
assert.deepEqual(titles("a/c"), ["Ferrell Van Build"], "short words match whole, not acacia");
assert.deepEqual(titles("vans with showers"), ["Daniel Van Build"], "filler and plurals");
assert.deepEqual(titles("sprinter starlink"), [], "every word has to match");
assert.equal(search(index, "sprintor").corrected, "sprinter", "typos");
assert.deepEqual(titles("zzzzqqq"), []);
assert.deepEqual(titles(" "), []);
assert.deepEqual(search(prepare([e("The Snowbird", "Van Build")]), "the").results.length, 1, "filler alone still matches a name");
assert.deepEqual(toWords("Caf\u00e9"), ["cafe"]);
console.log("search checks pass");
