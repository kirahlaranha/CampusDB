import assert from "node:assert/strict";
import { test } from "node:test";
import {
  categoryOf,
  emptyFilters,
  filterOrganizations,
  groupOf,
  interestsOf,
} from "../src/lib/filters.ts";

const club = {
  name: "Example Club",
  classification_display: "Non-Technical Club",
  directory_subcategory: "Performing Arts",
  activity_domains: ["Drama"],
  focus_areas: ["Drama", "Music"],
};

test("legacy group names prefer non-technical over technical", () => {
  assert.equal(groupOf(club), "Non-Technical Clubs");
  assert.equal(groupOf({ ...club, directory_group: "Technical Clubs" }), "Technical Clubs");
  assert.equal(groupOf({ classification_display: null }), "Other");
});

test("dropdown values and filters use the same normalized fields", () => {
  assert.deepEqual(interestsOf(club), ["Drama", "Music"]);
  assert.equal(categoryOf(club), "Performing Arts");
  const selections = {
    ...emptyFilters,
    category: categoryOf(club),
    interest: "Music",
    query: " DRAMA ",
  };
  assert.deepEqual(filterOrganizations([club], selections), [club]);
});

test("missing metadata is allowed and category choices are exact", () => {
  assert.deepEqual(interestsOf({ focus_areas: null, activity_domains: null }), []);
  assert.deepEqual(filterOrganizations([club], { ...emptyFilters, category: "Arts" }), []);
});
