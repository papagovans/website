/* npx tsx scripts/check-advisor.ts: whose calendar each kind of lead sees. */
import assert from "node:assert";
import { advisorFor } from "../lib/advisor.ts";
const R = "95020812", L = "105805544", J = "530851649", GONE = "96210271";
assert.equal(advisorFor(null, false, "lexys"), "lexys"); // new
assert.equal(advisorFor({}, false, "rachel"), "rachel"); // just created, no owner yet
assert.equal(advisorFor({ lead_owner_day_one: L, hubspot_owner_id: R }, false, "rachel"), "lexys"); // original advisor first
assert.equal(advisorFor({ hubspot_owner_id: R }, false, "lexys"), "rachel"); // no original on record
assert.equal(advisorFor({ lead_owner_day_one: GONE, hubspot_owner_id: GONE }, false, "lexys"), "lexys"); // former advisor
assert.equal(advisorFor({ lead_owner_day_one: R, hubspot_owner_id: R }, true, "lexys"), "jeremy"); // open deal
assert.equal(advisorFor({ hubspot_owner_id: J, lifecyclestage: "customer" }, false, "lexys"), "jeremy");
assert.equal(advisorFor({ hubspot_owner_id: J, lifecyclestage: "lead" }, false, "lexys"), "lexys");
console.log("ok");
