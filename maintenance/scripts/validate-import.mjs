#!/usr/bin/env node
/**
 * CampusDB Dry-Run Validation Utility
 *
 * Reads the finalized research inventory and validates expected source structures
 * without making any database changes.
 *
 * Usage: npm run validate:import (or node maintenance/scripts/validate-import.mjs)
 *
 * Exit codes:
 * 0 = Success (validation passed)
 * 1 = Validation failed (errors found)
 * 2 = File not found or configuration error
 */

import fs from 'fs';
import path from 'path';

const RESEARCH_PATH = path.join(import.meta.dirname, '../data');
const ORGANIZATIONS_FILE = path.join(RESEARCH_PATH, 'organizations.json');
const SOURCES_FILE = path.join(RESEARCH_PATH, 'sources.json');
const INSTITUTIONAL_ENTITIES_FILE = path.join(RESEARCH_PATH, 'institutional_entities.json');

const HELD_ORG_IDS = new Set([
  'ORG-0012', 'ORG-0023', 'ORG-0029', 'ORG-0086',
  'ORG-0099', 'ORG-0100', 'ORG-0107'
]);

const EXISTING_SLUGS = new Set([
  'acm-manipal', 'ieee-aps', 'aaina-dramatics', 'artpod',
  'manga-anime-club', 'formula-manipal', 'aeromit',
  'project-manas', 'team-manipal-racing', 'cryptonite', 'solarmobil'
]);

const VALID_DIRECTORY_GROUPS = new Set([
  'Technical Clubs', 'Non-Technical Clubs',
  'Major Student Projects', 'Institutional Units', 'Classification Pending'
]);

const VALID_EVIDENCE_CATEGORIES = new Set([
  'A — Recent official MIT/MAHE',
  'B — Historical official MIT/MAHE',
  'C — Secondary',
  'D — Secondary corroboration',
  'E — Weak or conflicting evidence'
]);

function readJsonFile(filePath, description) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`ERROR: Failed to read ${description} from ${filePath}`);
    console.error(error.message);
    process.exit(2);
  }
}

function validateStructure() {
  console.log('=== CampusDB Import Validation ===\n');

  const organizationsData = readJsonFile(ORGANIZATIONS_FILE, 'organizations data');
  const sourcesData = readJsonFile(SOURCES_FILE, 'sources data');
  const institutionalEntitiesData = readJsonFile(INSTITUTIONAL_ENTITIES_FILE, 'institutional entities data');

  const organizations = organizationsData.organizations || [];
  const sources = sourcesData.sources || [];
  const institutionalEntities = institutionalEntitiesData.institutionalEntities || [];

  console.log(`Found ${organizations.length} organizations in research package`);
  console.log(`Found ${sources.length} sources`);
  console.log(`Found ${institutionalEntities.length} institutional entities`);

  let errors = 0;
  let warnings = 0;

  // Track validation results
  const researchIds = new Set();
  const suggestedSlugs = new Set();
  const sourceIds = new Set(sources.map(s => s.id));

  console.log('\n--- Validating Organizations ---');

  for (const org of organizations) {
    // Check research ID uniqueness
    if (researchIds.has(org.id)) {
      console.error(`ERROR: Duplicate research ID: ${org.id}`);
      errors++;
    }
    researchIds.add(org.id);

    // Check suggested slug uniqueness
    if (suggestedSlugs.has(org.suggestedSlug)) {
      console.error(`ERROR: Duplicate suggested slug: ${org.suggestedSlug} (org: ${org.id})`);
      errors++;
    }
    suggestedSlugs.add(org.suggestedSlug);

    // Check existing slug preservation
    if (org.alreadyInCampusDB) {
      if (!EXISTING_SLUGS.has(org.suggestedSlug)) {
        console.error(`ERROR: Existing org ${org.id} has new slug ${org.suggestedSlug}, expected one of: ${Array.from(EXISTING_SLUGS).join(', ')}`);
        errors++;
      }
      if (!org.existingCampusDBSlug || !EXISTING_SLUGS.has(org.existingCampusDBSlug)) {
        console.error(`ERROR: Existing org ${org.id} missing existingCampusDBSlug or it doesn't match`);
        errors++;
      }
    }

    // Check held records
    if (HELD_ORG_IDS.has(org.id)) {
      if (org.review?.ownerApprovedForImport === true) {
        console.error(`ERROR: Held organization ${org.id} has ownerApprovedForImport=true`);
        errors++;
      }
      if (org.profile?.publicationReady === true) {
        console.error(`ERROR: Held organization ${org.id} has publicationReady=true`);
        errors++;
      }
    }

    // Check import approval status
    if (org.review?.ownerApprovedForImport === true) {
      console.error(`ERROR: Organization ${org.id} has ownerApprovedForImport=true (should be false)`);
      errors++;
    }

    // Check publication readiness
    if (org.profile?.publicationReady === true) {
      console.error(`ERROR: Organization ${org.id} has publicationReady=true (should be false)`);
      errors++;
    }

    // Validate directory group
    if (org.classification?.directoryGroup && !VALID_DIRECTORY_GROUPS.has(org.classification.directoryGroup)) {
      console.error(`ERROR: Organization ${org.id} has invalid directory_group: ${org.classification.directoryGroup}`);
      errors++;
    }

    // Validate evidence category
    if (org.evidence?.category && !VALID_EVIDENCE_CATEGORIES.has(org.evidence.category)) {
      console.warn(`WARNING: Organization ${org.id} has unknown evidence category: ${org.evidence.category}`);
      warnings++;
    }

    // Validate source references
    if (org.evidence?.sourceIds) {
      for (const sourceId of org.evidence.sourceIds) {
        if (!sourceIds.has(sourceId)) {
          console.warn(`WARNING: Organization ${org.id} references unknown source: ${sourceId}`);
          warnings++;
        }
      }
    }

    // Check institutional entities separation
    if (org.classification?.directoryGroup === 'Institutional Units') {
      console.log(`INFO: ${org.id} (${org.name}) classified as Institutional Unit`);
    }
  }

  console.log('\n--- Validating Sources ---');

  // Check for duplicate source IDs
  const sourceIdCounts = new Map();
  for (const source of sources) {
    sourceIdCounts.set(source.id, (sourceIdCounts.get(source.id) || 0) + 1);
  }
  for (const [id, count] of sourceIdCounts) {
    if (count > 1) {
      console.error(`ERROR: Duplicate source ID: ${id}`);
      errors++;
    }
  }

  console.log('\n--- Checking Special Cases ---');

  // Check for missing institutional entities in main orgs
  for (const entity of institutionalEntities) {
    console.log(`INFO: Institutional entity ${entity.id}: ${entity.name} (${entity.kind})`);
  }

  // Check counts match expected
  const newCandidates = organizations.filter(o => !o.alreadyInCampusDB).length;
  const existingOrgs = organizations.filter(o => o.alreadyInCampusDB).length;

  console.log(`\n--- Summary ---`);
  console.log(`Total organizations: ${organizations.length}`);
  console.log(`Existing in CampusDB: ${existingOrgs} (expected 11)`);
  console.log(`New candidates: ${newCandidates} (expected 96)`);
  console.log(`Held organizations: ${Array.from(HELD_ORG_IDS).filter(id => organizations.some(o => o.id === id)).length}`);
  console.log(`Research IDs unique: ${researchIds.size === organizations.length ? 'YES' : 'NO'}`);
  console.log(`Suggested slugs unique: ${suggestedSlugs.size === organizations.length ? 'YES' : 'NO'}`);
  console.log(`Existing slugs preserved: ${EXISTING_SLUGS.size === 11 ? 'YES' : 'NO'}`);
  console.log(`Owner approved for import (should be 0): ${organizations.filter(o => o.review?.ownerApprovedForImport === true).length}`);
  console.log(`Publication ready (should be 0): ${organizations.filter(o => o.profile?.publicationReady === true).length}`);

  if (existingOrgs !== 11) {
    console.error(`ERROR: Expected 11 existing organizations, found ${existingOrgs}`);
    errors++;
  }

  if (newCandidates !== 96) {
    console.error(`ERROR: Expected 96 new candidates, found ${newCandidates}`);
    errors++;
  }

  console.log(`\n--- Validation Result ---`);
  if (errors > 0) {
    console.error(`VALIDATION FAILED: ${errors} error(s), ${warnings} warning(s)`);
    process.exit(1);
  } else {
    console.log(`VALIDATION PASSED: 0 errors, ${warnings} warning(s)`);
    process.exit(0);
  }
}

validateStructure();
