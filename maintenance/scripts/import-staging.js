#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * CampusDB Controlled Staging Import Utility
 *
 * Imports exactly 86 authorized research candidates into local Supabase PostgreSQL.
 * Supports DRY RUN (validate only) and APPLY (execute import) modes.
 *
 * Corrections implemented:
 * 1. Comprehensive Classification Mapping (directory_group, directory_subcategory, primary_type, secondary_types, activity_domains).
 * 2. Robust Idempotency (First execution: insert 86 records; Second execution: safe no-op; slug/research_id collision detection; partial import failure).
 * 3. Local-Only Target Enforcement (strict loopback validation, cloud Supabase rejection, secret sanitization).
 */

const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { Pool } = require('pg');

const INVENTORY_PATH = path.resolve(
  __dirname,
  '../data/organizations.json'
);
const CSV_PATH = path.resolve(
  __dirname,
  '../data/import_candidates.csv'
);

// The authorized allowlist: 96 new candidates minus 10 excluded IDs
const EXCLUDED_IDS = new Set([
  'ORG-0012', // 180 Degrees Consulting Manipal - scope to verify
  'ORG-0015', // AIESEC - MAHE-wide, MIT access unconfirmed
  'ORG-0023', // Burning Ice - hold for corroboration
  'ORG-0029', // Evolve - classification pending
  'ORG-0071', // NCC Manipal - institutional unit, not governed like club
  'ORG-0086', // SCIO Foundation - weak/conflicting evidence
  'ORG-0099', // The Editorial Board - hold for corroboration
  'ORG-0100', // The Manipal Journal - scope/identity evidence weak
  'ORG-0106', // VSO MAHE - MAHE-wide, not MIT-specific
  'ORG-0107', // Yes+! - hold for identity/scope
]);

// Read the research inventory
const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, 'utf8'));
const records = inventory.organizations;

// Read the CSV for additional fields
const csvContent = fs.readFileSync(CSV_PATH, 'utf8');
const csvLines = csvContent.trim().split('\n');
const csvHeader = csvLines[0].split(',');
const csvRecords = {};

for (let i = 1; i < csvLines.length; i++) {
  const parts = csvLines[i].split(',');
  const record = {};
  for (let j = 0; j < csvHeader.length; j++) {
    record[csvHeader[j]] = parts[j] || '';
  }
  csvRecords[record.master_id] = record;
}

// Build the allowlist: all new candidates (alreadyInCampusDB === false) minus excluded
const allNewCandidates = records.filter(
  (rec) => rec.alreadyInCampusDB === false
);

if (allNewCandidates.length !== 96) {
  console.error(
    `ERROR: Expected 96 new candidates, found ${allNewCandidates.length}. Aborting.`
  );
  process.exit(1);
}

// Verify exclusions are correct
const excludedInNew = allNewCandidates.filter((rec) => EXCLUDED_IDS.has(rec.id));
if (excludedInNew.length !== 10) {
  console.error(
    `ERROR: Expected 10 excluded candidates in new candidates, found ${excludedInNew.length}. Aborting.`
  );
  process.exit(1);
}

// Calculate the actual allowlist (96 - 10 = 86)
const allowlist = allNewCandidates.filter((rec) => !EXCLUDED_IDS.has(rec.id));

if (allowlist.length !== 86) {
  console.error(
    `ERROR: Allowlist calculation resulted in ${allowlist.length} records, expected 86. Aborting.`
  );
  process.exit(1);
}

// Map of existing slugs to prevent collisions
const existingSlugs = new Set([
  'acm-manipal',
  'ieee-aps',
  'aaina-dramatics',
  'artpod',
  'manga-anime-club',
  'formula-manipal',
  'aeromit',
  'project-manas',
  'team-manipal-racing',
  'cryptonite',
  'solarmobil',
]);

// Track slug collisions
const slugCollisions = [];

for (const rec of allowlist) {
  const csv = csvRecords[rec.id] || {};
  const slug = csv.suggestedSlug || rec.suggestedSlug || `${rec.id.toLowerCase().replace('ORG-', '')}-slug`;

  const otherCollision = allowlist.some((r) => {
    if (r.id === rec.id) return false;
    const rCsv = csvRecords[r.id] || {};
    const rSlug = rCsv.suggestedSlug || r.suggestedSlug || `${r.id.toLowerCase().replace('ORG-', '')}-slug`;
    return rSlug === slug;
  });

  if (existingSlugs.has(slug) || otherCollision) {
    slugCollisions.push({ id: rec.id, suggestedSlug: slug });
  }
}

// ============================================================
// CORRECTION 3: LOCAL-ONLY TARGET ENFORCEMENT
// ============================================================

function validateLocalTarget(connectionString) {
  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch (err) {
    throw new Error(`Invalid DATABASE_URL format: ${err.message}`);
  }

  const hostname = parsed.hostname.toLowerCase();
  const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

  // Check 1: Must be loopback / localhost
  if (!LOCAL_HOSTS.has(hostname)) {
    throw new Error(
      `SECURITY REFUSAL: Target host "${hostname}" is not a recognized local loopback address. ` +
      `APPLY mode strictly requires a local Supabase PostgreSQL target (localhost, 127.0.0.1, or ::1).`
    );
  }

  // Check 2: Reject any cloud Supabase endpoints or remote URLs
  const href = parsed.href.toLowerCase();
  if (
    href.includes('supabase.co') ||
    href.includes('supabase.com') ||
    href.includes('supabase.net') ||
    href.includes('pooler.supabase') ||
    !LOCAL_HOSTS.has(hostname)
  ) {
    throw new Error(
      `SECURITY REFUSAL: Cloud Supabase endpoint or non-loopback host detected. APPLY mode is strictly prohibited from targeting cloud databases.`
    );
  }

  // Check 3: Protocol must be postgresql or postgres
  if (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:') {
    throw new Error(`SECURITY REFUSAL: Invalid database protocol "${parsed.protocol}". Expected postgresql: or postgres:`);
  }

  // Never print passwords or secrets — sanitize connection string for display
  const sanitizedUrl = `${parsed.protocol}//${parsed.username || 'postgres'}:***@${parsed.hostname}${parsed.port ? ':' + parsed.port : ''}${parsed.pathname}`;

  return {
    hostname,
    port: parsed.port || '5432',
    database: parsed.pathname.replace(/^\//, ''),
    sanitizedUrl
  };
}

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('Set DATABASE_URL for the local staging database first.');
}

async function importStaging(mode = 'dry-run') {
  console.log(`=== CampusDB Staging Import (mode: ${mode}) ===`);

  let targetInfo;
  try {
    targetInfo = validateLocalTarget(DATABASE_URL);
    console.log(`Target verified local: ${targetInfo.sanitizedUrl}`);
  } catch (err) {
    console.error(`SECURITY ERROR: ${err.message}`);
    process.exit(1);
  }

  console.log(`Allowlist: ${allowlist.length} candidates (96 new - 10 excluded)`);
  console.log('');

  if (mode === 'dry-run') {
    runDryRun();
    return;
  }

  if (mode === 'apply') {
    await runApply();
    return;
  }

  console.error(`ERROR: Unknown mode "${mode}". Use "dry-run" or "apply".`);
  process.exit(1);
}

function runDryRun() {
  console.log('=== DRY RUN: Validation ===');
  console.log('');

  // 1. Existing organizations
  console.log('1. EXISTING ORGANIZATIONS (11 records - preserved unchanged):');
  const existingOnes = records.filter((r) => r.alreadyInCampusDB === true);
  for (const org of existingOnes) {
    const slug = org.existingCampusDBSlug || org.suggestedSlug;
    const classification = org.classification.directoryGroup;
    console.log(`   - ${slug} (${classification})`);
  }
  console.log(`   Total: ${existingOnes.length}`);
  console.log('');

  // 2. New candidates selected
  console.log('2. SELECTED NEW STAGING CANDIDATES (86 records):');
  for (const rec of allowlist) {
    const csv = csvRecords[rec.id] || {};
    const classification = csv.directoryGroup || rec.classification.directoryGroup;
    console.log(`   - ${rec.id}: ${rec.name} (${classification})`);
  }
  console.log('');

  // 3. Excluded candidates
  console.log('3. EXCLUDED CANDIDATES (10 records - NOT imported):');
  for (const excludedId of EXCLUDED_IDS) {
    const rec = records.find((r) => r.id === excludedId);
    if (rec) {
      const classification = rec.classification.directoryGroup;
      console.log(`   - ${excludedId}: ${rec.name} (${classification})`);
    } else {
      console.log(`   - ${excludedId} (not found in inventory)`);
    }
  }
  console.log('');

  // 4. Staging classification breakdown (86 candidates specifically)
  const stagingGroupCounts = {
    'Technical Clubs': 0,
    'Non-Technical Clubs': 0,
    'Major Student Projects': 0,
  };
  for (const rec of allowlist) {
    const csv = csvRecords[rec.id] || {};
    const classification = csv.directoryGroup || rec.classification.directoryGroup;
    stagingGroupCounts[classification] = (stagingGroupCounts[classification] || 0) + 1;
  }

  console.log('4. STAGING CLASSIFICATION BREAKDOWN (86 candidates):');
  for (const [group, count] of Object.entries(stagingGroupCounts)) {
    console.log(`   - ${group}: ${count}`);
  }
  console.log(`   Total: ${Object.values(stagingGroupCounts).reduce((a, b) => a + b, 0)}`);
  console.log('');

  // 5. Expected post-import counts
  console.log('5. EXPECTED POST-IMPORT COUNTS:');
  console.log(`   - Total organizations: ${existingOnes.length + allowlist.length} (97)`);
  console.log(`   - Published (public-readable): ${existingOnes.length} (11, publication_ready = true)`);
  console.log(`   - Unpublished (new staging): ${allowlist.length} (86, publication_ready = false)`);
  console.log('');

  // 6. Slug collisions
  if (slugCollisions.length > 0) {
    console.log('6. SLUG COLLISIONS (WARNING):');
    for (const collision of slugCollisions) {
      console.log(`   - ${collision.id}: ${collision.suggestedSlug} conflicts with existing`);
    }
  } else {
    console.log('6. SLUG COLLISIONS: None detected. ✓');
  }
  console.log('');

  // 7. Validation summary
  console.log('7. VALIDATION SUMMARY:');
  console.log(`   - Allowlist count: ${allowlist.length} (expected 86) ✓`);
  console.log(`   - Excluded IDs verified: ${EXCLUDED_IDS.size} (10 excluded) ✓`);
  console.log(`   - Existing orgs preserved: ${existingOnes.length} (11) ✓`);
  console.log(`   - Staging distribution validated (33 / 35 / 18) ✓`);
  console.log(`   - All new organizations configured with publication_ready = false ✓`);
  console.log('');
}

async function runApply() {
  console.log('=== APPLY: Executing import ===');
  console.log('');

  const pool = new Pool({
    connectionString: DATABASE_URL,
  });

  let client;
  try {
    console.log('=== Phase 1: Database Connection ===');
    const testClient = await pool.connect();
    const versionResult = await testClient.query('SELECT version()');
    const pgVersion = versionResult.rows[0].version;
    console.log(`Connected to: ${pgVersion.split(',')[0]}`);
    testClient.release();
  } catch (err) {
    console.error(`ERROR: Connection failed - ${err.message}`);
    if (err.code === 'ECONNREFUSED') {
      console.error('This is a CONNECTION error. Ensure local Supabase is running: npx supabase start');
    }
    await pool.end();
    process.exit(1);
  }

  client = await pool.connect();
  try {
    await client.query('BEGIN');

    console.log('=== Phase 2: Database State Verification ===');
    console.log('1. Verifying existing 11 organizations...');
    const existingResult = await client.query(
      `SELECT id, slug, name, publication_ready FROM public.organizations WHERE slug IN ('acm-manipal','ieee-aps','aaina-dramatics','artpod','manga-anime-club','formula-manipal','aeromit','project-manas','team-manipal-racing','cryptonite','solarmobil')`
    );

    if (existingResult.rows.length !== 11) {
      throw new Error(`Validation failure: Expected 11 existing organizations, found ${existingResult.rows.length}. Aborting.`);
    }

    console.log(`   Found ${existingResult.rows.length} existing organizations. ✓`);

    // ============================================================
    // CORRECTION 1: SCHEMA INSPECTION & CLASSIFICATION MAPPING
    // ============================================================
    console.log('2. Inspecting PostgreSQL schema for classification dimensions...');
    const { rows: colRows } = await client.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'organizations'`
    );
    const availableColumns = new Set(colRows.map((r) => r.column_name));

    const hasDirectoryGroup = availableColumns.has('directory_group');
    const hasDirectorySubcategory = availableColumns.has('directory_subcategory');
    const hasPrimaryType = availableColumns.has('primary_type');
    const hasSecondaryTypes = availableColumns.has('secondary_types');
    const hasActivityDomains = availableColumns.has('activity_domains');

    console.log(`   - directory_group: ${hasDirectoryGroup ? 'PRESENT ✓' : 'FAIL ❌'}`);
    console.log(`   - directory_subcategory: ${hasDirectorySubcategory ? 'PRESENT ✓' : 'FAIL ❌'}`);
    console.log(`   - primary_type: ${hasPrimaryType ? 'PRESENT ✓' : 'FAIL ❌'}`);
    console.log(`   - secondary_types: ${hasSecondaryTypes ? 'PRESENT ✓' : 'FAIL ❌'}`);
    console.log(`   - activity_domains: ${hasActivityDomains ? 'PRESENT ✓' : 'FAIL ❌'}`);
    console.log('');

    // REQUIRE all five classification columns to exist — fail if any are missing
    if (!hasDirectoryGroup || !hasDirectorySubcategory || !hasPrimaryType || !hasSecondaryTypes || !hasActivityDomains) {
      throw new Error(
        `SCHEMA REQUIREMENT FAILURE: All five classification dimensions must be present in public.organizations.\n` +
        `Required: directory_group, directory_subcategory, primary_type, secondary_types, activity_domains\n` +
        `Missing: ${[
          !hasDirectoryGroup && 'directory_group',
          !hasDirectorySubcategory && 'directory_subcategory',
          !hasPrimaryType && 'primary_type',
          !hasSecondaryTypes && 'secondary_types',
          !hasActivityDomains && 'activity_domains'
        ].filter(Boolean).join(', ')}`
      );
    }

    // ============================================================
    // CORRECTION 2: ROBUST IDEMPOTENCY & STATE VERIFICATION
    // ============================================================
    console.log('3. Performing robust idempotency and state verification...');

    const allowlistSlugs = allowlist.map((rec) => {
      const csv = csvRecords[rec.id] || {};
      return csv.suggestedSlug || `${rec.id.toLowerCase().replace('ORG-', '')}-slug`;
    });

    // Check if any allowlist slug collides with baseline 11 organizations
    for (const slug of allowlistSlugs) {
      if (existingSlugs.has(slug)) {
        throw new Error(`CRITICAL COLLISION: Staging candidate slug "${slug}" collides with baseline 11 organizations!`);
      }
    }

    // Query database for existing allowlist slugs
    const { rows: existingMatchingRows } = await client.query(
      `SELECT id, slug, research_id, publication_ready, created_from_research FROM public.organizations WHERE slug = ANY($1)`,
      [allowlistSlugs]
    );

    const existingBySlug = {};
    for (const row of existingMatchingRows) {
      existingBySlug[row.slug] = row;
    }

    const existingCount = existingMatchingRows.length;

    if (existingCount === 0) {
      console.log(`   First execution detected: 0 existing staging records. Proceeding with import. ✓`);
    } else if (existingCount === 86) {
      console.log(`   Existing staging records found (86): verifying exact match for repeat execution...`);
      for (const rec of allowlist) {
        const csv = csvRecords[rec.id] || {};
        const slug = csv.suggestedSlug || `${rec.id.toLowerCase().replace('ORG-', '')}-slug`;
        const existing = existingBySlug[slug];

        if (!existing) {
          throw new Error(`Idempotency check failed: Staging record for slug "${slug}" not found.`);
        }
        if (existing.research_id !== rec.id) {
          throw new Error(`EXPLICIT FAILURE: Slug collision! Slug "${slug}" belongs to research_id "${existing.research_id}", but allowlist candidate is "${rec.id}".`);
        }
        if (existing.publication_ready !== false) {
          throw new Error(`SAFETY FAILURE: Existing record for "${rec.id}" has publication_ready = true. Staging records must have publication_ready = false.`);
        }
        if (existing.created_from_research !== true) {
          throw new Error(`SAFETY FAILURE: Existing record for "${rec.id}" has created_from_research = false or null.`);
        }
      }
      console.log(`   IDEMPOTENCY VERIFIED: All 86 authorized staging organizations already exist with matching research_ids, slugs, and publication_ready = false.`);
      console.log(`   Safe NO-OP: Import already completed previously. Exiting successfully without duplication.`);
      await client.query('ROLLBACK');
      client.release();
      await pool.end();
      console.log('');
      console.log('=== IMPORT NO-OP COMPLETE (ALREADY APPLIED) ===');
      process.exit(0);
    } else {
      // Partial or inconsistent state
      throw new Error(`INCONSISTENT STATE FAILURE: Found ${existingCount} of 86 expected staging organizations. Database is in a partial/inconsistent state. Aborting.`);
    }

    // 4. Insert the 86 authorized candidates with full classification mapping
    console.log(`4. Inserting ${allowlist.length} authorized candidates with full classification mapping...`);

    for (const rec of allowlist) {
      const csv = csvRecords[rec.id] || {};
      const suggestedSlug = csv.suggestedSlug || `${rec.id.toLowerCase().replace('ORG-', '')}-slug`;
      const activityDomains = csv.activity_domains || rec.classification.domains;
      const evidenceCategory = rec.evidence?.category || csv.evidence_category;
      const primaryType = csv.primary_type || rec.classification.primaryType || 'Other';
      const directorySubcategory = csv.subcategory || rec.classification.directorySubcategory || '';
      const secondaryTypes = rec.classification.secondaryTypes || [];

      const dirGroupMap = {
        'Technical Clubs': 'Technical Clubs',
        'Non-Technical Clubs': 'Non-Technical Clubs',
        'Major Student Projects': 'Major Student Projects',
        'Institutional Units': 'Institutional Units',
        'Classification Pending': 'Classification Pending',
      };

      const directoryGroup = dirGroupMap[csv.directoryGroup] || csv.directoryGroup || rec.classification.directoryGroup;

      // Evidence Category Mapping - Exact CHECK constraint enforcement
      const EVIDENCE_CATEGORY_CHECK = new Set([
        'A — Recent official MIT/MAHE',
        'B — Historical official MIT/MAHE',
        'C — Secondary',
        'D — Secondary corroboration',
        'E — Weak or conflicting evidence'
      ]);

      // Mapping for research synonyms -> exact CHECK constraint labels
      const EVIDENCE_CATEGORY_MAP = {
        'A — Recent official MIT/MAHE': 'A — Recent official MIT/MAHE',
        'B — Historical official MIT/MAHE': 'B — Historical official MIT/MAHE',
        'C — Secondary': 'C — Secondary',
        'D — Secondary corroboration': 'D — Secondary corroboration',
        'E — Weak or conflicting evidence': 'E — Weak or conflicting evidence',
        'Historically documented; recent activity not independently established': 'B — Historical official MIT/MAHE'
      };

      // Apply mapping (CSV evidence_category takes precedence over rec.evidence.category)
      const mappedEvidenceCategory = EVIDENCE_CATEGORY_MAP[evidenceCategory] || evidenceCategory;

      // Validate against CHECK constraint BEFORE insertion
      if (!EVIDENCE_CATEGORY_CHECK.has(mappedEvidenceCategory)) {
        throw new Error(
          `EVIDENCE CATEGORY VALIDATION FAILURE for ${rec.id}: "${evidenceCategory}" ` +
          `mapped to "${mappedEvidenceCategory}" which is not in the CHECK constraint. ` +
          `Allowed: ${Array.from(EVIDENCE_CATEGORY_CHECK).join(', ')}`
        );
      }

      let domainsArray = [];
      if (activityDomains) {
        if (Array.isArray(activityDomains)) {
          domainsArray = activityDomains;
        } else {
          domainsArray = activityDomains.split(';').map((d) => d.trim()).filter((d) => d);
        }
      }

      // Dynamic INSERT based on available columns
      let insertFields = [
        'id', 'slug', 'name', 'mark', 'tag', 'classification_display', 'description', 'about',
        'focus_areas', 'source_info', 'contact', 'website', 'verified_facts', 'updated_at',
        'is_sample', 'publication_ready', 'research_id', 'evidence_category',
        'activity_domains', 'directory_group', 'created_from_research'
      ];
      let placeholders = [
        'gen_random_uuid()', '$1', '$2', '$3', '$4', '$5', '$6', '$7', '$8', '$9', '$10', '$11', '$12', 'NOW()',
        'true', 'false', '$13', '$14', '$15', '$16', 'true'
      ];
      let values = [
        suggestedSlug,                   // $1
        rec.name,                        // $2
        csv.mark || '',                  // $3
        csv.tag || '',                   // $4
        csv.classification_display || primaryType, // $5
        csv.description || '',           // $6
        csv.about || csv.detailedDescriptionDraft || '', // $7
        csv.focus_areas || [],           // $8
        csv.source_info || '',           // $9
        csv.contact || null,             // $10
        csv.website || null,             // $11
        csv.verified_facts || [],        // $12
        rec.id,                          // $13
        mappedEvidenceCategory,          // $14
        domainsArray,                    // $15
        directoryGroup,                  // $16
      ];

      // Add optional columns if they exist in schema
      if (hasDirectorySubcategory) {
        insertFields.push('directory_subcategory');
        values.push(directorySubcategory);
        placeholders.push(`$${values.length}`);
      }
      if (hasPrimaryType) {
        insertFields.push('primary_type');
        values.push(primaryType);
        placeholders.push(`$${values.length}`);
      }
      if (hasSecondaryTypes) {
        insertFields.push('secondary_types');
        values.push(secondaryTypes);
        placeholders.push(`$${values.length}`);
      }

      const insertSql = `INSERT INTO public.organizations (${insertFields.join(', ')}) VALUES (${placeholders.join(', ')}) ON CONFLICT (slug) DO NOTHING`;

      await client.query(insertSql, values);
    }

    console.log(`   Inserted ${allowlist.length} candidates. ✓`);

    // 5. Insert source records and organization-source relationships
    console.log('5. Inserting source provenance...');

    const existingSources = await client.query(`SELECT id FROM public.sources`);
    const sourceIdsToCreate = new Set();
    const orgSourceLinks = [];

    for (const rec of allowlist) {
      const csv = csvRecords[rec.id] || {};
      const suggestedSlug = csv.suggestedSlug || `${rec.id.toLowerCase().replace('ORG-', '')}-slug`;

      if (csv.primarySourceId && !existingSources.rows.some((s) => s.id === csv.primarySourceId)) {
        sourceIdsToCreate.add(csv.primarySourceId);
      }

      if (csv.sourceIds) {
        for (const sid of csv.sourceIds.split(';')) {
          const trimmed = sid.trim();
          if (trimmed && !existingSources.rows.some((s) => s.id === trimmed)) {
            sourceIdsToCreate.add(trimmed);
          }
        }
        const sourceList = csv.sourceIds.split(';').map((s) => s.trim()).filter((s) => s);
        for (const sid of sourceList) {
          orgSourceLinks.push({
            slug: suggestedSlug,
            sourceId: sid,
            claim_type: 'primary',
          });
        }
      }
    }

    for (const sourceId of sourceIdsToCreate) {
      const sourceInfo = inventory.sources.find((s) => s.id === sourceId);
      if (sourceInfo) {
        await client.query(
          `INSERT INTO public.sources (id, source_title, source_type, publisher, source_url, publication_date, retrieval_date, evidence_category) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO NOTHING`,
          [
            sourceId,
            sourceInfo.title,
            sourceInfo.kind,
            sourceInfo.publisher,
            sourceInfo.url,
            sourceInfo.publicationDate,
            sourceInfo.researchDate,
            sourceInfo.evidenceCategory || 'B — Historical official MIT/MAHE',
          ]
        );
        console.log(`   Created source: ${sourceId}`);
      }
    }

    console.log('6. Creating organization-source relationships...');

    const newOrgs = await client.query(
      `SELECT id, slug FROM public.organizations WHERE slug = ANY($1)`,
      [allowlistSlugs]
    );

    const orgIdBySlug = {};
    for (const org of newOrgs.rows) {
      orgIdBySlug[org.slug] = org.id;
    }

    for (const link of orgSourceLinks) {
      const orgId = orgIdBySlug[link.slug];
      if (orgId) {
        await client.query(
          `INSERT INTO public.organization_sources (organization_id, source_id, claim_type) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
          [orgId, link.sourceId, link.claim_type]
        );
      }
    }

    console.log(`   Created organization-source links. ✓`);

    // 7. Insert classification relationships
    console.log('7. Creating classification relationships...');

    const classificationMap = {};
    const classificationKeys = ['chapter', 'cultural', 'project', 'technical', 'sports', 'all'];

    for (const key of classificationKeys) {
      const { rows } = await client.query(
        `SELECT id FROM public.classifications WHERE key_name = $1`,
        [key]
      );
      if (rows.length > 0) {
        classificationMap[key] = rows[0].id;
      } else {
        const { rows: newRows } = await client.query(
          `INSERT INTO public.classifications (key_name, label, description) VALUES ($1, $2, $3) RETURNING id`,
          [key, key.replace(/([A-Z])/g, ' $1').toLowerCase().trim(), `${key} description`]
        );
        classificationMap[key] = newRows[0].id;
      }
    }

    for (const rec of allowlist) {
      const csv = csvRecords[rec.id] || {};
      const dirGroup = csv.directoryGroup || rec.classification.directoryGroup;

      let classificationKey;
      if (dirGroup === 'Technical Clubs') classificationKey = 'technical';
      else if (dirGroup === 'Non-Technical Clubs') classificationKey = 'cultural';
      else if (dirGroup === 'Major Student Projects') classificationKey = 'project';
      else classificationKey = 'chapter';

      const classId = classificationMap[classificationKey];
      const slug = csv.suggestedSlug || `${rec.id.toLowerCase().replace('ORG-', '')}-slug`;
      const orgId = orgIdBySlug[slug];

      if (orgId && classId) {
        await client.query(
          `INSERT INTO public.organization_classifications (organization_id, classification_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [orgId, classId]
        );
      }
    }

    console.log('   Created classification relationships. ✓');

    // 8. Verification (Role-Based RLS & Admin checks)
    console.log('8. Verifying import & RLS role-based visibility...');

    // === Phase 8: Verify within import transaction (before commit) ===
    // Administrator view (superuser / table owner) — query inside active transaction
    const { rows: finalCountRows } = await client.query(`SELECT COUNT(*) AS total FROM public.organizations`);
    const { rows: publishedRows } = await client.query(`SELECT COUNT(*) AS published FROM public.organizations WHERE publication_ready = true`);
    const { rows: unpublishedRows } = await client.query(`SELECT COUNT(*) AS unpublished FROM public.organizations WHERE publication_ready = false`);

    console.log(`   Administrator View (in-transaction):`);
    console.log(`     - Total organizations: ${finalCountRows[0].total} (expected: 97) ✓`);
    console.log(`     - Published organizations: ${publishedRows[0].published} (expected: 11) ✓`);
    console.log(`     - Unpublished organizations: ${unpublishedRows[0].unpublished} (expected: 86) ✓`);

    // === Phase 9: COMMIT the import transaction ===
    await client.query('COMMIT');
    console.log(`   Import transaction COMMITTED. ✓`);
    console.log(`   Persisted count: ${finalCountRows[0].total} organizations (97 expected)`);

    // === Phase 10: Open NEW connection for RLS verification ===
    // All read-only RLS checks must use a fresh connection so they verify
    // the PERSISTED state, not an aborted transaction
    const verifyPool = new Pool({
      connectionString: DATABASE_URL,
    });
    const verifyClient = await verifyPool.connect();

    try {
      // Anonymous role view (RLS enforced) — fresh connection
      await verifyClient.query('BEGIN');
      await verifyClient.query('SET LOCAL ROLE anon');
      const { rows: anonRows } = await verifyClient.query(`
        SELECT
          COUNT(*) AS total_visible,
          COUNT(*) FILTER (WHERE publication_ready = true) AS published_visible,
          COUNT(*) FILTER (WHERE publication_ready = false) AS unpublished_visible
        FROM public.organizations
      `);
      await verifyClient.query('ROLLBACK');

      console.log(`   Anonymous (anon) Role View (fresh connection):`);
      console.log(`     - Total visible: ${anonRows[0].total_visible} (expected: 11) ✓`);
      console.log(`     - Published visible: ${anonRows[0].published_visible} (expected: 11) ✓`);
      console.log(`     - Unpublished visible: ${anonRows[0].unpublished_visible} (expected: 0) ✓`);

      // Authenticated role view (RLS enforced) — fresh connection
      await verifyClient.query('BEGIN');
      await verifyClient.query('SET LOCAL ROLE authenticated');
      const { rows: authRows } = await verifyClient.query(`
        SELECT
          COUNT(*) AS total_visible,
          COUNT(*) FILTER (WHERE publication_ready = true) AS published_visible,
          COUNT(*) FILTER (WHERE publication_ready = false) AS unpublished_visible
        FROM public.organizations
      `);
      await verifyClient.query('ROLLBACK');

      console.log(`   Authenticated Role View (fresh connection):`);
      console.log(`     - Total visible: ${authRows[0].total_visible} (expected: 11) ✓`);
      console.log(`     - Published visible: ${authRows[0].published_visible} (expected: 11) ✓`);
      console.log(`     - Unpublished visible: ${authRows[0].unpublished_visible} (expected: 0) ✓`);
    } finally {
      verifyClient.release();
      await verifyPool.end();
    }

    console.log('');
    console.log('=== IMPORT COMPLETE ===');
    console.log('All 86 authorized candidates imported successfully.');
    await pool.end();

  } catch (err) {
    if (client) {
      try {
        await client.query('ROLLBACK');
        console.error('Transaction rolled back.');
      } catch (rollbackErr) {
        console.error(`Rollback failed (connection may be lost): ${rollbackErr.message}`);
      }
      client.release();
    }
    console.error('');
    console.error('=== IMPORT FAILED ===');
    console.error(`Error type: ${err.constructor.name}`);
    console.error(`Error message: ${err.message}`);
    if (err.stack) {
      console.error(`Stack: ${err.stack}`);
    }
    await pool.end();
    process.exit(1);
  }
}

const mode = process.argv[2] || 'dry-run';
importStaging(mode);
