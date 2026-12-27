import assert from "node:assert/strict";
import { test } from "node:test";
import { groups } from "../src/lib/filters.ts";
import {
  POSTING_TYPES, displayType, filterListings, labels,
  missingTags, parseListingFilters, postingPageHref,
} from "../src/lib/posting-tags.ts";

const filters = (values) => parseListingFilters(values, groups);
const club = { name: "Formula Manipal", slug: "formula-manipal", mark: "FM", group: "Major Student Projects" };
const team = {
  organization: club, title: "Chassis team", posting_type: "project_opening",
  branch_tags: ["Mechanical", "Mechatronics"], interest_tags: ["CAD/CAE", "Automotive"],
  deadline: "2031-01-05T18:29:59Z",
};
const event = {
  ...team, title: "Vehicle launch", posting_type: "event", branch_tags: ["All Branches"],
  deadline: null,
};
const workshop = {
  ...team, title: "Design basics", posting_type: "workshop", branch_tags: ["Mechanical"],
  deadline: "2031-01-03T23:59:59+05:30",
};
const rows = [event, team, workshop];

test("four post types are offered, with legacy project openings displayed as recruitment", () => {
  assert.deepEqual(POSTING_TYPES.map((type) => labels[type]), ["Recruitment", "Workshop", "Event", "Announcement"]);
  assert.equal(displayType("project_opening"), "recruitment");
  assert.deepEqual(filterListings(rows, filters({ type: "recruitment" })), [team]);
  assert.deepEqual(filterListings(rows, filters({ type: "event" })), [event]);
  assert.equal(team.posting_type, "project_opening");
});

test("a combined search matches title, organization, acronym and selected tags", () => {
  const combined = {
    org: club.slug, group: club.group, branch: "Mechatronics", interest: "CAD/CAE", type: "recruitment",
  };
  for (const q of [" chassis ", "FORMULA    Manipal", "fm"]) {
    assert.deepEqual(filterListings(rows, filters({ ...combined, q })), [team]);
  }
  for (const change of [{ org: "another" }, { group: "Technical Clubs" }, { interest: "VLSI" }, { q: "absent" }]) {
    assert.deepEqual(filterListings(rows, filters({ ...combined, ...change })), []);
  }
});

test("all-branch posts match each specific branch while unknown branches remain unclassified", () => {
  const untagged = { ...team, branch_tags: undefined, interest_tags: undefined };
  const set = [...rows, untagged];
  assert.deepEqual(filterListings(set, filters({ branch: "CSE" })), [event]);
  assert.deepEqual(filterListings(set, filters({ branch: "Mechanical" })), rows);
  assert.deepEqual(filterListings(set, filters({})), set);
});

test("soonest deadline comes first, ties preserve recency and posts without deadlines come last", () => {
  const another = { ...team, title: "Powertrain" };
  const original = [...rows, another];
  assert.deepEqual(filterListings(original, filters({ sort: "deadline" })), [workshop, team, another, event]);
  assert.deepEqual(filterListings(original, filters({})), [event, team, workshop, another]);
});

test("malformed, duplicate and unknown filter values fall back to defaults", () => {
  assert.deepEqual(filters({ type: ["recruitment", "workshop"], interest: "Invalid", sort: "price",
    group: "wrong", branch: "missing", q: "   " }), filters({}));
});

test("page links retain active search and encode slash and plus signs", () => {
  assert.equal(postingPageHref("/portal", 2, filters({ q: "C++", interest: "CAD/CAE" })),
    "/portal?q=C%2B%2B&interest=CAD%2FCAE&page=2#postings");
  assert.equal(postingPageHref("/portal", 1), "/portal#postings");
});

test("only missing tag columns trigger a fallback to the previous schema", () => {
  assert.equal(missingTags({ code: "42703", message: "column branch_tags does not exist" }), true);
  assert.equal(missingTags({ code: "PGRST204", message: "unknown column interest_tags" }), true);
  assert.equal(missingTags({ code: "42703", message: "column title missing" }), false);
  assert.equal(missingTags({ code: "42501", message: "no access to branch_tags" }), false);
  assert.equal(missingTags(null), false);
});
