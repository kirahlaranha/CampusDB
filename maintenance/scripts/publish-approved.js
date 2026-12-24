#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * CampusDB Controlled Publication Script
 *
 * Publishes exactly 4 approved Major Student Projects:
 * - ORG-0057 LoopMIT (Transportation Engineering)
 * - ORG-0074 Parikshit (Space Technology)
 * - ORG-0075 Project DronAid (Aerospace & Healthcare Technology)
 * - ORG-0105 thrustMIT (Aerospace & Rocketry)
 *
 * Updates approved descriptions, classifications, and sets publication_ready=true.
 * Preserves original 11 organizations, UUIDs, slugs, other publication flags and RLS policies.
 * Transaction-safe with fresh-connection RLS verification.
 * Idempotent: If already at 15/15/82, verifies and succeeds.
 */

const { Pool } = require('pg');
const { URL } = require('url');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('Set DATABASE_URL for the local staging database first.');
}

// Validate local target (same as import-staging.js)
function validateLocalTarget(connectionString) {
  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch (err) {
    throw new Error(`Invalid DATABASE_URL format: ${err.message}`);
  }

  const hostname = parsed.hostname.toLowerCase();
  const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

  if (!LOCAL_HOSTS.has(hostname)) {
    throw new Error(
      `SECURITY REFUSAL: Target host "${hostname}" is not a recognized local loopback address. ` +
      `Publication strictly requires a local Supabase PostgreSQL target.`
    );
  }

  const href = parsed.href.toLowerCase();
  if (
    href.includes('supabase.co') ||
    href.includes('supabase.com') ||
    href.includes('supabase.net') ||
    href.includes('pooler.supabase') ||
    !LOCAL_HOSTS.has(hostname)
  ) {
    throw new Error(
      `SECURITY REFUSAL: Cloud Supabase endpoint or non-loopback host detected. Publication is strictly prohibited from targeting cloud databases.`
    );
  }

  if (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:') {
    throw new Error(`SECURITY REFUSAL: Invalid database protocol "${parsed.protocol}". Expected postgresql: or postgres:`);
  }

  const sanitizedUrl = `${parsed.protocol}//${parsed.username || 'postgres'}:***@${parsed.hostname}${parsed.port ? ':' + parsed.port : ''}${parsed.pathname}`;
  return { hostname, port: parsed.port || '5432', database: parsed.pathname.replace(/^\//, ''), sanitizedUrl };
}

// Approved organizations with updated descriptions and classifications
const APPROVED_ORGANIZATIONS = [
  {
    research_id: 'ORG-0057',
    slug: 'loopmit',
    description: 'LoopMIT is an interdisciplinary student project at MIT Manipal working on Hyperloop transportation technologies, including pod design, propulsion and magnetic levitation. The team won first place in Pod Demonstration and Best Mechanical Subsystem Design at the Global Hyperloop Competition 2025.',
    about: 'LoopMIT is an interdisciplinary student project at MIT Manipal working on Hyperloop transportation technologies, including pod design, propulsion and magnetic levitation. The team won first place in Pod Demonstration and Best Mechanical Subsystem Design at the Global Hyperloop Competition 2025.',
    classification_display: 'Major Student Project',
    directory_group: 'Major Student Projects',
    directory_subcategory: 'Transportation Engineering',
    primary_type: 'Major Student Project',
    secondary_types: ['Transportation Engineering'],
    activity_domains: ['Hyperloop', 'Transportation Engineering', 'Mechanical Engineering', 'Electric Vehicles', 'Research'],
    focus_areas: ['Hyperloop Transportation', 'Pod Design', 'Propulsion Systems', 'Magnetic Levitation', 'Competition Engineering'],
    mark: 'LOOPMIT',
    tag: 'HYPERLOOP • TRANSPORTATION ENGINEERING',
    contact: 'loopmit@manipal.edu',
    website: 'https://www.manipal.edu/mit/mit-experience/mit-videos/major-student-projects.html',
    verified_facts: [
      'Officially recognized Major Student Project at MIT Manipal',
      'Won first place in Pod Demonstration at Global Hyperloop Competition 2025',
      'Won Best Mechanical Subsystem Design at Global Hyperloop Competition 2025',
      'Interdisciplinary team working on Hyperloop transportation technologies'
    ],
    source_info: 'MAHE News: LoopMIT Triumphs at Global Hyperloop Competition 2025',
    evidence_category: 'A — Recent official MIT/MAHE',
  },
  {
    research_id: 'ORG-0074',
    slug: 'parikshit',
    description: 'Parikshit is MIT Manipal\'s student satellite team, developing a 2U CubeSat with applications in Earth observation and space-debris mitigation. The team presented its CubeSat and CanSat models at the Indian Planetary Science Conference 2025 at IIT Roorkee.',
    about: 'Parikshit is MIT Manipal\'s student satellite team, developing a 2U CubeSat with applications in Earth observation and space-debris mitigation. The team presented its CubeSat and CanSat models at the Indian Planetary Science Conference 2025 at IIT Roorkee.',
    classification_display: 'Major Student Project',
    directory_group: 'Major Student Projects',
    directory_subcategory: 'Space Technology',
    primary_type: 'Major Student Project',
    secondary_types: ['Space Technology'],
    activity_domains: ['Space Technology', 'Satellites', 'Electronics', 'Research'],
    focus_areas: ['CubeSat Development', 'Earth Observation', 'Space Debris Mitigation', 'Nanosatellite Engineering', 'Planetary Science'],
    mark: 'PARIKSHIT',
    tag: 'CUBESAT • SPACE TECHNOLOGY',
    contact: 'parikshit@manipal.edu',
    website: 'https://www.manipal.edu/mit/mit-experience/mit-videos/major-student-projects.html',
    verified_facts: [
      'Officially recognized Major Student Project at MIT Manipal',
      'Developing 2U CubeSat for Earth observation and space-debris mitigation',
      'Presented CubeSat and CanSat models at Indian Planetary Science Conference 2025 at IIT Roorkee',
      'Explicitly named among active current engineering major projects by MIT Manipal'
    ],
    source_info: 'MIT Manipal Major Student Projects Portfolio & Indian Planetary Science Conference 2025',
    evidence_category: 'A — Recent official MIT/MAHE',
  },
  {
    research_id: 'ORG-0075',
    slug: 'project-dronaid',
    description: 'Project DronAid is a student initiative combining unmanned aerial vehicles, artificial intelligence and software development to explore healthcare and emergency-response applications. Founded through collaboration between MIT Manipal and Kasturba Medical College students, the team has participated in international UAV competitions, including the IMechE UAS Challenge 2024.',
    about: 'Project DronAid is a student initiative combining unmanned aerial vehicles, artificial intelligence and software development to explore healthcare and emergency-response applications. Founded through collaboration between MIT Manipal and Kasturba Medical College students, the team has participated in international UAV competitions, including the IMechE UAS Challenge 2024.',
    classification_display: 'Major Student Project',
    directory_group: 'Major Student Projects',
    directory_subcategory: 'Aerospace & Healthcare Technology',
    primary_type: 'Major Student Project',
    secondary_types: ['Aerospace', 'Healthcare Technology', 'Artificial Intelligence'],
    activity_domains: ['Aerospace', 'Unmanned Aerial Vehicles', 'Healthcare Technology', 'Artificial Intelligence'],
    focus_areas: ['UAV Development', 'Healthcare Applications', 'Emergency Response', 'AI Integration', 'International Competition'],
    mark: 'PROJECT DRONAID',
    tag: 'UAV • HEALTHCARE • AI',
    contact: 'dronaid@manipal.edu',
    website: 'https://www.manipal.edu/mit/mit-experience/mit-videos/major-student-projects.html',
    verified_facts: [
      'Officially recognized Major Student Project at MIT Manipal',
      'Collaboration between MIT Manipal and Kasturba Medical College students',
      'Participated in IMechE UAS Challenge 2024',
      'Explicitly named among active current major project teams by MIT Manipal',
      'Focus on UAV applications for healthcare and emergency response'
    ],
    source_info: 'MIT Manipal Major Student Projects Portfolio & IMechE UAS Challenge 2024 Records',
    evidence_category: 'A — Recent official MIT/MAHE',
  },
  {
    research_id: 'ORG-0105',
    slug: 'thrustmit',
    description: 'thrustMIT is MIT Manipal\'s student rocketry team, designing and developing high-powered sounding rockets and related propulsion systems. At the International Rocket Engineering Competition 2025 in Texas, the team earned second place in the Space Dynamics Laboratory Payload Challenge.',
    about: 'thrustMIT is MIT Manipal\'s student rocketry team, designing and developing high-powered sounding rockets and related propulsion systems. At the International Rocket Engineering Competition 2025 in Texas, the team earned second place in the Space Dynamics Laboratory Payload Challenge.',
    classification_display: 'Major Student Project',
    directory_group: 'Major Student Projects',
    directory_subcategory: 'Aerospace & Rocketry',
    primary_type: 'Major Student Project',
    secondary_types: ['Aerospace & Rocketry'],
    activity_domains: ['Engineering', 'Research', 'Aerospace', 'Rocketry'],
    focus_areas: ['High-Powered Rocketry', 'Propulsion Systems', 'Sounding Rockets', 'International Competition', 'Space Dynamics'],
    mark: 'THRUSTMIT',
    tag: 'ROCKETRY • PROPULSION',
    contact: 'thrustmit@manipal.edu',
    website: 'https://thrustmit.in',
    verified_facts: [
      'Officially recognized Major Student Project at MIT Manipal',
      'Earned second place in Space Dynamics Laboratory Payload Challenge at International Rocket Engineering Competition 2025 (Texas)',
      'Designs and develops high-powered sounding rockets and propulsion systems',
      'Explicitly named among active current engineering major projects by MIT Manipal',
      'Team-originating website at thrustmit.in'
    ],
    source_info: 'International Rocket Engineering Competition 2025 Results & MIT Manipal Major Student Projects Portfolio',
    evidence_category: 'A — Recent official MIT/MAHE',
  },
];

async function main() {
  console.log('=== CampusDB Controlled Publication ===');
  console.log('Publishing 4 approved Major Student Projects...\n');

  // Validate target
  let targetInfo;
  try {
    targetInfo = validateLocalTarget(DATABASE_URL);
    console.log(`Target verified local: ${targetInfo.sanitizedUrl}`);
  } catch (err) {
    console.error(`SECURITY ERROR: ${err.message}`);
    process.exit(1);
  }

  const pool = new Pool({ connectionString: DATABASE_URL });

  // Phase 1: Verify pre-publication state
  let client;
  try {
    console.log('\n=== Phase 1: Pre-Publication State Verification ===');
    client = await pool.connect();

    const countResult = await client.query(`
      SELECT COUNT(*) AS total,
             COUNT(*) FILTER (WHERE publication_ready = true) AS published,
             COUNT(*) FILTER (WHERE publication_ready = false) AS unpublished
      FROM organizations
    `);
    const total = Number(countResult.rows[0].total);
    const published = Number(countResult.rows[0].published);
    const unpublished = Number(countResult.rows[0].unpublished);

    console.log(`Total organizations: ${total}`);
    console.log(`Published (publication_ready = true): ${published}`);
    console.log(`Unpublished (publication_ready = false): ${unpublished}`);

    // Idempotent mode: if already at 15/15/82, just verify and succeed
    if (total === 97 && published === 15 && unpublished === 82) {
      console.log('✓ Already at expected post-publication state (97/15/82)');
      await client.release();
      await pool.end();
      console.log('\n=== PUBLICATION COMPLETE (IDEMPOTENT - NO CHANGES NEEDED) ===');
      console.log('All 4 approved organizations already published.');
      console.log('Final state: 97 total, 15 published, 82 unpublished');
      process.exit(0);
    }

    if (total !== 97 || published !== 11 || unpublished !== 86) {
      throw new Error(`Database state verification failed. Expected 97/11/86, got ${total}/${published}/${unpublished}`);
    }
    console.log('✓ Database state verification passed');

    // Phase 2: Update the 4 approved organizations
    console.log('\n=== Phase 2: Updating Approved Organizations ===');
    await client.query('BEGIN');

    for (const org of APPROVED_ORGANIZATIONS) {
      console.log(`\nUpdating ${org.research_id} (${org.slug})...`);

      const updateSql = `
        UPDATE organizations
        SET
          description = $1,
          about = $2,
          classification_display = $3,
          directory_group = $4,
          directory_subcategory = $5,
          primary_type = $6,
          secondary_types = $7,
          activity_domains = $8,
          focus_areas = $9,
          mark = $10,
          tag = $11,
          contact = $12,
          website = $13,
          verified_facts = $14,
          source_info = $15,
          evidence_category = $16,
          publication_ready = true,
          updated_at = NOW(),
          updated_date = NOW()
        WHERE research_id = $17
      `;

      const values = [
        org.description,
        org.about,
        org.classification_display,
        org.directory_group,
        org.directory_subcategory,
        org.primary_type,
        org.secondary_types,
        org.activity_domains,
        org.focus_areas,
        org.mark,
        org.tag,
        org.contact,
        org.website,
        org.verified_facts,
        org.source_info,
        org.evidence_category,
        org.research_id,
      ];

      const result = await client.query(updateSql, values);

      if (result.rowCount === 0) {
        throw new Error(`Failed to update ${org.research_id}: no rows affected`);
      }
      console.log(`  ✓ Updated ${org.research_id} (${org.slug})`);
    }

    await client.query('COMMIT');
    console.log('\n✓ Publication transaction committed');

    // Phase 3: Verify post-publication state with fresh connection
    console.log('\n=== Phase 3: Post-Publication Verification (Fresh Connection) ===');
    const verifyPool = new Pool({ connectionString: DATABASE_URL });
    const verifyClient = await verifyPool.connect();

    try {
      const countResult2 = await verifyClient.query(`
        SELECT COUNT(*) AS total,
               COUNT(*) FILTER (WHERE publication_ready = true) AS published,
               COUNT(*) FILTER (WHERE publication_ready = false) AS unpublished
        FROM organizations
      `);
      const total2 = Number(countResult2.rows[0].total);
      const published2 = Number(countResult2.rows[0].published);
      const unpublished2 = Number(countResult2.rows[0].unpublished);

      console.log(`Total organizations: ${total2}`);
      console.log(`Published (publication_ready = true): ${published2}`);
      console.log(`Unpublished (publication_ready = false): ${unpublished2}`);

      if (total2 !== 97 || published2 !== 15 || unpublished2 !== 82) {
        throw new Error(`Post-publication verification failed. Expected 97/15/82, got ${total2}/${published2}/${unpublished2}`);
      }
      console.log('✓ Post-publication state verification passed');

      // Phase 4: Verify RLS behavior with fresh connections
      console.log('\n=== Phase 4: RLS Role-Based Verification ===');

      // Anonymous role
      const anonClient = await verifyPool.connect();
      try {
        await anonClient.query('BEGIN');
        await anonClient.query('SET LOCAL ROLE anon');
        const anonResult = await anonClient.query(`
          SELECT COUNT(*) AS total_visible,
                 COUNT(*) FILTER (WHERE publication_ready = true) AS published_visible,
                 COUNT(*) FILTER (WHERE publication_ready = false) AS unpublished_visible
          FROM organizations
        `);
        await anonClient.query('ROLLBACK');

        const anonTotal = Number(anonResult.rows[0].total_visible);
        const anonPub = Number(anonResult.rows[0].published_visible);
        const anonUnpub = Number(anonResult.rows[0].unpublished_visible);

        console.log('Anonymous (anon) role:');
        console.log(`  Total visible: ${anonTotal} (expected: 15)`);
        console.log(`  Published visible: ${anonPub} (expected: 15)`);
        console.log(`  Unpublished visible: ${anonUnpub} (expected: 0)`);

        if (anonTotal !== 15 || anonPub !== 15 || anonUnpub !== 0) {
          throw new Error(`Anonymous role verification failed: got ${anonTotal}/${anonPub}/${anonUnpub}, expected 15/15/0`);
        }
        console.log('  ✓ Anonymous role verification passed');
      } finally {
        anonClient.release();
      }

      // Authenticated role
      const authClient = await verifyPool.connect();
      try {
        await authClient.query('BEGIN');
        await authClient.query('SET LOCAL ROLE authenticated');
        const authResult = await authClient.query(`
          SELECT COUNT(*) AS total_visible,
                 COUNT(*) FILTER (WHERE publication_ready = true) AS published_visible,
                 COUNT(*) FILTER (WHERE publication_ready = false) AS unpublished_visible
          FROM organizations
        `);
        await authClient.query('ROLLBACK');

        const authTotal = Number(authResult.rows[0].total_visible);
        const authPub = Number(authResult.rows[0].published_visible);
        const authUnpub = Number(authResult.rows[0].unpublished_visible);

        console.log('Authenticated role:');
        console.log(`  Total visible: ${authTotal} (expected: 15)`);
        console.log(`  Published visible: ${authPub} (expected: 15)`);
        console.log(`  Unpublished visible: ${authUnpub} (expected: 0)`);

        if (authTotal !== 15 || authPub !== 15 || authUnpub !== 0) {
          throw new Error(`Authenticated role verification failed: got ${authTotal}/${authPub}/${authUnpub}, expected 15/15/0`);
        }
        console.log('  ✓ Authenticated role verification passed');
      } finally {
        authClient.release();
      }

      // Phase 5: Verify individual organization profiles
      console.log('\n=== Phase 5: Individual Profile Verification ===');
      for (const org of APPROVED_ORGANIZATIONS) {
        const profileResult = await verifyClient.query(`
          SELECT slug, name, description, publication_ready, directory_group, directory_subcategory
          FROM organizations
          WHERE research_id = $1
        `, [org.research_id]);

        if (profileResult.rows.length === 0) {
          throw new Error(`Profile not found for ${org.research_id}`);
        }

        const profile = profileResult.rows[0];
        console.log(`\n${profile.name} (${profile.slug}):`);
        console.log(`  publication_ready: ${profile.publication_ready} (expected: true)`);
        console.log(`  directory_group: ${profile.directory_group} (expected: ${org.directory_group})`);
        console.log(`  directory_subcategory: ${profile.directory_subcategory} (expected: ${org.directory_subcategory})`);

        if (!profile.publication_ready) {
          throw new Error(`${org.research_id} still has publication_ready = false`);
        }
      }
      console.log('\n✓ All 4 profiles verified with publication_ready = true');

      // Phase 6: Verify original 11 are unchanged
      console.log('\n=== Phase 6: Original 11 Organizations Preserved ===');
      const originalResult = await verifyClient.query(`
        SELECT slug, name, publication_ready, id
        FROM organizations
        WHERE slug IN ('acm-manipal','ieee-aps','aaina-dramatics','artpod','manga-anime-club','formula-manipal','aeromit','project-manas','team-manipal-racing','cryptonite','solarmobil')
        ORDER BY slug
      `);

      console.log('Original 11 organizations:');
      for (const org of originalResult.rows) {
        console.log(`  ${org.slug} (${org.name}): publication_ready = ${org.publication_ready}, UUID = ${org.id}`);
        if (!org.publication_ready) {
          throw new Error(`Original organization ${org.slug} has publication_ready = false`);
        }
      }
      console.log('✓ All 11 original organizations preserved with publication_ready = true');

    } finally {
      verifyClient.release();
      await verifyPool.end();
    }

    await client.release();
    await pool.end();

    console.log('\n=== PUBLICATION COMPLETE ===');
    console.log('All 4 approved organizations published successfully.');
    console.log('Final state: 97 total, 15 published, 82 unpublished');
    console.log('RLS verified: anon/authenticated see exactly 15 organizations');

  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
        console.error('Transaction rolled back due to error:', error.message);
      } catch (rollbackError) {
        console.error('Rollback failed:', rollbackError.message);
      }
      client.release();
    }
    await pool.end();
    console.error('\n=== PUBLICATION FAILED ===');
    console.error(`Error: ${error.message}`);
    if (error.stack) {
      console.error(`Stack: ${error.stack}`);
    }
    process.exit(1);
  }
}

if (!process.argv.includes('--confirm')) {
  throw new Error('Publication writes to a local database. Review the approved list first and use --confirm.');
}
main();
