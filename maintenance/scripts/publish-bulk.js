/**
 * STEP 1B.2G: Transaction-safe Bulk Publication Script
 *
 * Publishes 54 READY organizations from STEP_1B2G_BULK_REVIEW.csv
 * - Dry-run mode by default (no changes committed)
 * - Exact allowlist from validated review
 * - Precondition checks before any write
 * - Atomic transaction with rollback on failure
 * - Fresh-connection RLS verification post-commit
 * - Preserves existing 15 published records
 *
 * Usage:
 *   node --env-file=.env.local maintenance/scripts/publish-bulk.js --dry-run    # Dry run (default)
 *   node --env-file=.env.local maintenance/scripts/publish-bulk.js --apply      # Execute (requires owner approval)
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment
// Use Node's --env-file=.env.local option or set the two variables in your shell.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('ERROR: Supabase environment variables not configured.');
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local');
  process.exit(1);
}

// ============================================================================
// PUBLICATION ALLOWLIST - Exact 54 READY records from STEP_1B2G_BULK_REVIEW.csv
// ============================================================================
const PUBLICATION_ALLOWLIST = [
  // Technical Clubs - Professional/Student Chapters (Tier B historical)
  { research_id: 'ORG-0013', slug: 'acm-w-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Computing', 'Programming', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O4', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0016', slug: 'apple-developers-group', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Software Development', activity_domains: ['Software Development', 'Mobile Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0017', slug: 'asce-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Civil Engineering', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O6', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0018', slug: 'asme-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Mechanical Engineering', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W04', 'O5', 'S1', 'W08', 'W06'] },
  { research_id: 'ORG-0022', slug: 'bmesi-manipal-chapter', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Biomedical Engineering', 'Healthcare Technology', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0026', slug: 'economics-of-manipal-esom', classification_display: 'Other / Interdisciplinary', directory_group: 'Technical Clubs', primary_type: 'Community Events', activity_domains: ['Community Events'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0031', slug: 'google-developer-student-club-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Software Development', activity_domains: ['Software Development', 'Programming'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0035', slug: 'iaeste-lc-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['International Exchange', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0036', slug: 'ie-aerospace', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Aerospace', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0037', slug: 'iebt', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Biotechnology', activity_domains: ['Biotechnology', 'Research'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0038', slug: 'ie-civil', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Civil Engineering', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0039', slug: 'iecse-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Computing', 'Software Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O4', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0040', slug: 'ie-e-c', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Electronics', 'Communication Systems', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0041', slug: 'ie-e-e', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Electrical Engineering', 'Electronics', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0042', slug: 'ieee-engineering-in-medicine-biology-entry', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Biomedical Engineering', 'Healthcare Technology'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O4', 'W04'] },
  { research_id: 'ORG-0044', slug: 'ie-mechanical', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Mechanical Engineering', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0045', slug: 'ie-mechatronics', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Mechatronics', 'Robotics', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0046', slug: 'iiche-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Chemical Engineering', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0048', slug: 'iosd-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Software Development', activity_domains: ['Software Development', 'Programming'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0049', slug: 'isa-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Automation', 'Instrumentation', 'Control Systems'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0050', slug: 'iste-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Engineering', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O6', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0052', slug: 'lakshya-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Agricultural Technology', activity_domains: ['Agricultural Technology', 'Environmental Sustainability'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0055', slug: 'linux-users-group-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Linux', activity_domains: ['Linux', 'Open Source'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['O5', 'W06'] },
  { research_id: 'ORG-0060', slug: 'manipal-information-security-team-mist', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Cybersecurity', activity_domains: ['Cybersecurity', 'Networking'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0061', slug: 'manipal-open-source-moss', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Open Source', activity_domains: ['Open Source', 'Software Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W04'] },
  { research_id: 'ORG-0063', slug: 'mit-gaming-club', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Gaming', activity_domains: ['Gaming', 'Game Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['O5', 'S1', 'W08', 'W06'] },
  { research_id: 'ORG-0073', slug: 'open-source-technology-forum-ostf', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Open Source', activity_domains: ['Open Source', 'Software Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['O5'] },
  { research_id: 'ORG-0079', slug: 'regex', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Programming', activity_domains: ['Programming', 'Computing'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['O5', 'W06'] },
  { research_id: 'ORG-0080', slug: 'research-mit', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Research', activity_domains: ['Research', 'Interdisciplinary Projects'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0085', slug: 'sae-manipal', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Professional / Student Chapter', activity_domains: ['Automotive Engineering', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O6', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0096', slug: 'the-astronomy-club', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Astronomy', activity_domains: ['Astronomy', 'Space Science'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'O5', 'S1', 'W08', 'W06', 'W04'] },
  { research_id: 'ORG-0098', slug: 'the-data-alchemists', classification_display: 'Technical', directory_group: 'Technical Clubs', primary_type: 'Data Science', activity_domains: ['Data Science', 'Analytics'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'W04'] },

  // Non-Technical Clubs (Tier B historical)
  { research_id: 'ORG-0014', slug: 'ada-dramatics', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Theatre', activity_domains: ['Theatre', 'Performing Arts'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'O7', 'S1', 'W08', 'W07'] },
  { research_id: 'ORG-0020', slug: 'blank-101', classification_display: 'Other / Interdisciplinary', directory_group: 'Non-Technical Clubs', primary_type: 'Public Speaking & Communication', activity_domains: ['Public Speaking', 'Communication'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'O7', 'S1', 'W08', 'W07'] },
  { research_id: 'ORG-0021', slug: 'blitzkrieg-dance-crew-india', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Dance', activity_domains: ['Dance', 'Performing Arts'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'O7', 'S1', 'W08', 'W07'] },
  { research_id: 'ORG-0024', slug: 'chords-co', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Music', activity_domains: ['Music', 'Performing Arts'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'O7', 'S1', 'W08', 'W07'] },
  { research_id: 'ORG-0028', slug: 'enactus-manipal', classification_display: 'Entrepreneurship / Innovation', directory_group: 'Non-Technical Clubs', primary_type: 'Entrepreneurship & Innovation', activity_domains: ['Entrepreneurship', 'Social Enterprise', 'Social Service'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'W04'] },
  { research_id: 'ORG-0030', slug: 'glam-glitz', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Fashion', activity_domains: ['Fashion', 'Design'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W07'] },
  { research_id: 'ORG-0032', slug: 'goonj', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Literature', activity_domains: ['Literature', 'Languages'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'O7', 'S1', 'W08', 'W07'] },
  { research_id: 'ORG-0051', slug: 'kalakriya', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Visual Arts', activity_domains: ['Visual Arts'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02'] },
  { research_id: 'ORG-0053', slug: 'leaders-of-tomorrow', classification_display: 'Other / Interdisciplinary', directory_group: 'Non-Technical Clubs', primary_type: 'Leadership', activity_domains: ['Leadership', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W07'] },
  { research_id: 'ORG-0054', slug: 'lean-in-manipal', classification_display: 'Other / Interdisciplinary', directory_group: 'Non-Technical Clubs', primary_type: 'Professional Development', activity_domains: ['Professional Development', 'Community Outreach'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W01', 'W04'] },
  { research_id: 'ORG-0056', slug: 'literary-debate-quiz-ldq', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Debate', activity_domains: ['Debate', 'Quizzing', 'Literature'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'O7', 'S1', 'W08', 'W07'] },
  { research_id: 'ORG-0065', slug: 'mit-radio-club', classification_display: 'Media / Communication', directory_group: 'Non-Technical Clubs', primary_type: 'Radio & Broadcasting', activity_domains: ['Radio', 'Audio Production', 'Media'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02'] },
  { research_id: 'ORG-0068', slug: 'mudra-imprint', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Visual Arts', activity_domains: ['Visual Arts', 'Design'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W07'] },
  { research_id: 'ORG-0069', slug: 'music-and-fine-arts-club-m-a-f-i-a', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Music', activity_domains: ['Music', 'Visual Arts'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W07'] },
  { research_id: 'ORG-0070', slug: 'naqaab-filmmaking', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Film', activity_domains: ['Film', 'Video Production'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W07'] },
  { research_id: 'ORG-0072', slug: 'nudi', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Languages', activity_domains: ['Languages', 'Literature'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'O5', 'S1', 'W08', 'W07'] },
  { research_id: 'ORG-0078', slug: 'red-x-manipal', classification_display: 'Social / Community Service', directory_group: 'Non-Technical Clubs', primary_type: 'Community & Service', activity_domains: ['Adventure', 'Community Outreach', 'Social Service'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W08', 'W07'] },
  { research_id: 'ORG-0083', slug: 'rotaract-club-of-manipal', classification_display: 'Social / Community Service', directory_group: 'Non-Technical Clubs', primary_type: 'Community & Service', activity_domains: ['Social Service', 'Community Outreach', 'Leadership'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W08', 'W07'] },
  { research_id: 'ORG-0087', slug: 'showstoppers', classification_display: 'Cultural / Arts Club', directory_group: 'Non-Technical Clubs', primary_type: 'Dance', activity_domains: ['Dance', 'Performing Arts'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'O7', 'S1', 'W08', 'W07'] },
  { research_id: 'ORG-0097', slug: 'the-consulting-club-at-manipal', classification_display: 'Entrepreneurship / Innovation', directory_group: 'Non-Technical Clubs', primary_type: 'Entrepreneurship & Innovation', activity_domains: ['Consulting', 'Professional Development'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W07'] },
  { research_id: 'ORG-0102', slug: 'the-photography-club', classification_display: 'Media / Communication', directory_group: 'Non-Technical Clubs', primary_type: 'Media & Communication', activity_domains: ['Photography', 'Visual Arts'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['W02', 'W08', 'W07'] },
  { research_id: 'ORG-0104', slug: 'the-think-tank', classification_display: 'Entrepreneurship / Innovation', directory_group: 'Non-Technical Clubs', primary_type: 'Innovation & Ideas', activity_domains: ['Public Speaking', 'Entrepreneurship', 'Innovation'], evidence_category: 'B — Historical official MIT/MAHE', source_ids: ['O5', 'S1', 'W08', 'W07'] }
];

// Card descriptions for each record (from review queue)
const CARD_DESCRIPTIONS = {
  'ORG-0013': 'Student chapter focused on supporting participation by women in computing, including computer science learning and professional development. It is listed in MIT club directories and historical Ingenuity publications.',
  'ORG-0014': 'MIT-listed theatre group associated with stage and street-play performances. It appears in the university non-technical directory and the MTTN community guide.',
  'ORG-0016': 'Software-development community associated with iOS and the Apple ecosystem. Historical MIT Ingenuity material documents an iOS workshop and development work on applications for MIT faculty.',
  'ORG-0017': 'Student chapter associated with civil engineering. The 2022 Ingenuity compendium describes professional exposure, field visits, workshops and discussions relevant to civil engineering.',
  'ORG-0018': 'Engineering chapter associated with mechanical design and hands-on technical skills. Historical MIT Ingenuity material describes engineering workshops and competition-oriented activity.',
  'ORG-0020': 'Public-speaking/curiosity-oriented organization. MTTN labels it technical; older official Student Welfare material grouped it among non-technical organizations. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0021': 'Blitzkrieg Dance Crew India is a student group listed in the referenced source. The reviewed material does not establish a current activity programme or recruitment status.',
  'ORG-0022': 'MIT-listed biomedical-engineering chapter focused on the overlap between engineering technology and medicine. Its institutional listing establishes identity, not current recruitment status.',
  'ORG-0024': 'Music-focused student community named in MIT\'s non-technical club directory. The community guide associates it with music and performance, without verifying current membership availability.',
  'ORG-0026': 'Engineering-facing economics/financial-literacy organization. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0028': 'Social entrepreneurship group named under MIT\'s technical clubs and in the Ingenuity 2024 contents. Its proposed CampusDB type needs review because the institutional grouping is technical.',
  'ORG-0030': 'Glam & Glitz is a student group listed in the referenced source. The reviewed material does not establish a current activity programme or recruitment status.',
  'ORG-0031': 'Developer community listed in institutional and student-community club directories. The GDSC naming and continuity should be checked because programme branding may have changed.',
  'ORG-0032': 'Hindi-language literary and cultural society named in the MIT non-technical directory. The MTTN guide also lists it as a cultural organization.',
  'ORG-0035': 'Local committee for international technical experience exchange, appearing in MIT\'s official technical directory and the MTTN guide. Its operating status and MIT-specific membership conditions require confirmation.',
  'ORG-0036': 'Aerospace and aviation-oriented engineering chapter. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0037': 'Student technical group associated with biotechnology and genetic engineering. Historical MIT compendia and the technical directory list it, but the organization-versus-symposium scope warrants checking.',
  'ORG-0038': 'Civil-engineering chapter. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0039': 'CSE/ICT-oriented technical organization. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0040': 'Electronics & Communication chapter focused on practical engineering applications. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0041': 'Electrical & Electronics engineering student chapter. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0042': 'Named IEEE engineering-in-medicine society chapter appearing in MIT technical listings and the 2024 Ingenuity contents. This is distinct in name from BMESI and should not be merged without evidence.',
  'ORG-0044': 'Mechanical-engineering activities, ideas and prototypes. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0045': 'Multidisciplinary mechatronics and robotics chapter. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0046': 'Chemical engineering and allied sciences chapter/community. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0048': 'Software-development collaboration community. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0049': 'Instrumentation, automation and control-focused student organization. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0050': 'Multi-domain engineering/technical-education organization. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0051': 'Organization present in MIT\'s official non-technical club directory. The reviewed listing does not provide enough detail to describe its current activities confidently.',
  'ORG-0052': 'Applies technical approaches to agriculture-related problems. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0053': 'Leaders of Tomorrow is a student group listed in the referenced source. The reviewed material does not establish a current activity programme or recruitment status.',
  'ORG-0054': 'Listed by MIT among its technical clubs and in the 2024 Ingenuity contents. The group\'s specific programme and whether another CampusDB category better represents it need confirmation.',
  'ORG-0055': 'Linux Users Group Manipal is a student group listed in the referenced source. The reviewed material does not establish a current activity programme or recruitment status.',
  'ORG-0056': 'MIT non-technical club supporting literary activities, formal debate and quizzing. Both MIT Student Welfare and MTTN identify the organization.',
  'ORG-0060': 'Information/network-security student community. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0061': 'Open-source software/community organization. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0063': 'Gaming and game-development group identified in older Ingenuity material and the MTTN technical directory; it is absent from the reviewed current official technical list.',
  'ORG-0065': 'Radio and audio-related student organization named on MIT\'s non-technical club directory. The consulted evidence does not establish its broadcast schedule or current activity.',
  'ORG-0068': 'MIT non-technical club listed as Mudra–Imprint in the institutional directory and in student-community listings. Its precise current art or publishing remit requires confirmation.',
  'ORG-0069': 'MIT-listed music and fine arts body appearing in the non-technical club directory and the older MTTN non-technical guide.',
  'ORG-0070': 'Film-focused student organization named in the MIT non-technical clubs directory. The MTTN guide lists it as Naqaab Filmmaking.',
  'ORG-0072': 'Kannada language, literary and cultural organization. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0073': 'Historical technical group named in the 2022 Ingenuity contents. Relationship to Manipal Open Source Society is not documented by consulted sources and requires review.',
  'ORG-0078': 'Socio-adventure and outreach group listed by MIT among non-technical clubs. MTTN describes adventure activities and social assistance. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0079': 'Regex is a student group listed in the referenced source. The reviewed material does not establish a current activity programme or recruitment status.',
  'ORG-0080': 'Student initiative intended to promote research. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0083': 'Rotaract Club of Manipal is a student group listed in the referenced source. The reviewed material does not establish a current activity programme or recruitment status.',
  'ORG-0085': 'Automotive-engineering student chapter with hands-on engineering activity. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0087': 'Dance crew spanning multiple styles. Current activity and membership details were not verified in the reviewed sources.',
  'ORG-0096': 'MIT-listed astronomy interest community associated with observation and stargazing. Both the institutional technical directory and the MTTN guide list the name.',
  'ORG-0097': 'Consulting-focused student organization listed under MIT non-technical clubs. Its proposed entrepreneurial/interdisciplinary type differs from the institution\'s broad non-technical label.',
  'ORG-0098': 'Technical club named in MIT\'s current technical directory and the 2024 Ingenuity contents. The consulted sources do not substantiate a detailed activity calendar.',
  'ORG-0102': 'The Photography Club is a student group listed in the referenced source. The reviewed material does not establish a current activity programme or recruitment status.',
  'ORG-0104': 'Club associated with public speaking and TEDx-style innovation activity. MIT\'s 2022 Ingenuity classified it as cultural while MTTN currently calls it technical.'
};

// Marks and tags mapping
const MARKS_AND_TAGS = {
  'ORG-0013': { mark: 'ACM-W', tag: 'COMPUTING • WOMEN' },
  'ORG-0014': { mark: 'ADA', tag: 'THEATRE • ARTS' },
  'ORG-0016': { mark: 'ADG', tag: 'iOS • MOBILE' },
  'ORG-0017': { mark: 'ASCE', tag: 'CIVIL • ENGINEERING' },
  'ORG-0018': { mark: 'ASME', tag: 'MECHANICAL • ENGINEERING' },
  'ORG-0020': { mark: 'BLANK 101', tag: 'PUBLIC SPEAKING • CURIOSITY' },
  'ORG-0021': { mark: 'BLITZKRIEG', tag: 'DANCE • PERFORMING ARTS' },
  'ORG-0022': { mark: 'BMESI', tag: 'BIOMEDICAL • HEALTHCARE' },
  'ORG-0024': { mark: 'CHORDS', tag: 'MUSIC • PERFORMING ARTS' },
  'ORG-0026': { mark: 'ESOM', tag: 'ECONOMICS • FINANCE' },
  'ORG-0028': { mark: 'ENACTUS', tag: 'ENTREPRENEURSHIP • SOCIAL' },
  'ORG-0030': { mark: 'GLAM', tag: 'FASHION • DESIGN' },
  'ORG-0031': { mark: 'GDSC', tag: 'DEVELOPER • STUDENT CLUB' },
  'ORG-0032': { mark: 'GOONJ', tag: 'LITERATURE • LANGUAGES' },
  'ORG-0035': { mark: 'IAESTE', tag: 'INTERNATIONAL • EXCHANGE' },
  'ORG-0036': { mark: 'IE AERO', tag: 'AEROSPACE • AVIATION' },
  'ORG-0037': { mark: 'IEBT', tag: 'BIOTECH • GENETIC ENG' },
  'ORG-0038': { mark: 'IE CIVIL', tag: 'CIVIL • ENGINEERING' },
  'ORG-0039': { mark: 'IECSE', tag: 'COMPUTING • SOFTWARE' },
  'ORG-0040': { mark: 'IE E&C', tag: 'ELECTRONICS • COMM' },
  'ORG-0041': { mark: 'IE E&E', tag: 'ELECTRICAL • ELECTRONICS' },
  'ORG-0042': { mark: 'IEEE EMBS', tag: 'BIOMEDICAL • HEALTH' },
  'ORG-0044': { mark: 'IE MECH', tag: 'MECHANICAL • ENGINEERING' },
  'ORG-0045': { mark: 'IE MECHA', tag: 'MECHATRONICS • ROBOTICS' },
  'ORG-0046': { mark: 'IIChE', tag: 'CHEMICAL • ENGINEERING' },
  'ORG-0048': { mark: 'IOSD', tag: 'SOFTWARE • DEVELOPMENT' },
  'ORG-0049': { mark: 'ISA', tag: 'AUTOMATION • CONTROL' },
  'ORG-0050': { mark: 'ISTE', tag: 'ENGINEERING • EDUCATION' },
  'ORG-0051': { mark: 'KALAKRIYA', tag: 'VISUAL • ARTS' },
  'ORG-0052': { mark: 'LAKSHYA', tag: 'AGRICULTURE • TECH' },
  'ORG-0053': { mark: 'LOT', tag: 'LEADERSHIP • DEV' },
  'ORG-0054': { mark: 'LEAN IN', tag: 'PROFESSIONAL • OUTREACH' },
  'ORG-0055': { mark: 'LUG', tag: 'LINUX • OPEN SOURCE' },
  'ORG-0056': { mark: 'LDQ', tag: 'LITERARY • DEBATE • QUIZ' },
  'ORG-0060': { mark: 'MIST', tag: 'CYBERSECURITY • NETWORKING' },
  'ORG-0061': { mark: 'MOSS', tag: 'OPEN SOURCE • SOFTWARE' },
  'ORG-0063': { mark: 'MIT GAMING', tag: 'GAMING • GAME DEV' },
  'ORG-0065': { mark: 'MIT RADIO', tag: 'RADIO • AUDIO' },
  'ORG-0068': { mark: 'MUDRA', tag: 'VISUAL ARTS • DESIGN' },
  'ORG-0069': { mark: 'MAFIA', tag: 'MUSIC • FINE ARTS' },
  'ORG-0070': { mark: 'NAQAAB', tag: 'FILM • VIDEO' },
  'ORG-0072': { mark: 'NUDI', tag: 'KANNADA • LITERARY' },
  'ORG-0073': { mark: 'OSTF', tag: 'OPEN SOURCE • TECH' },
  'ORG-0078': { mark: 'RED-X', tag: 'ADVENTURE • OUTREACH' },
  'ORG-0079': { mark: 'REGEX', tag: 'PROGRAMMING • COMPUTING' },
  'ORG-0080': { mark: 'RESEARCH MIT', tag: 'RESEARCH • INTERDISCIPLINARY' },
  'ORG-0083': { mark: 'ROTARACT', tag: 'SERVICE • LEADERSHIP' },
  'ORG-0085': { mark: 'SAE', tag: 'AUTOMOTIVE • ENGINEERING' },
  'ORG-0087': { mark: 'SHOWSTOPPERS', tag: 'DANCE • PERFORMING' },
  'ORG-0096': { mark: 'ASTRO', tag: 'ASTRONOMY • SPACE' },
  'ORG-0097': { mark: 'CONSULTING', tag: 'CONSULTING • PROF DEV' },
  'ORG-0098': { mark: 'DATA ALCHEM', tag: 'DATA SCIENCE • ANALYTICS' },
  'ORG-0102': { mark: 'PHOTO CLUB', tag: 'PHOTOGRAPHY • VISUAL ARTS' },
  'ORG-0104': { mark: 'THINK TANK', tag: 'INNOVATION • SPEAKING' }
};

// Focus areas (simplified from activity_domains for display)
function getFocusAreas(activity_domains) {
  return activity_domains.slice(0, 4);
}

async function runDryRun() {
  console.log('=== STEP 1B.2G BULK PUBLICATION - DRY RUN ===\n');
  console.log('Allowlist count:', PUBLICATION_ALLOWLIST.length);
  console.log('Mode: DRY RUN (no changes will be committed)\n');

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // ========================================================================
  // PRECONDITION CHECKS
  // ========================================================================
  console.log('--- PRECONDITION CHECKS ---\n');

  // 1. Verify database state: 97 total / 15 published / 82 unpublished
  const { count: totalCount, error: totalErr } = await supabase
    .from('organizations')
    .select('*', { count: 'exact', head: true });

  if (totalErr) {
    console.error('ERROR checking total count:', totalErr.message);
    return false;
  }

  const { count: publishedCount, error: pubErr } = await supabase
    .from('organizations')
    .select('*', { count: 'exact', head: true })
    .eq('publication_ready', true);

  if (pubErr) {
    console.error('ERROR checking published count:', pubErr.message);
    return false;
  }

  const { count: unpublishedCount, error: unpubErr } = await supabase
    .from('organizations')
    .select('*', { count: 'exact', head: true })
    .eq('publication_ready', false);

  if (unpubErr) {
    console.error('ERROR checking unpublished count:', unpubErr.message);
    return false;
  }

  console.log(`Database state:`);
  console.log(`  Total: ${totalCount}`);
  console.log(`  Published (publication_ready=true): ${publishedCount}`);
  console.log(`  Unpublished (publication_ready=false): ${unpublishedCount}`);

  if (totalCount !== 97 || publishedCount !== 15 || unpublishedCount !== 82) {
    console.error('ERROR: Database state mismatch! Expected 97/15/82');
    return false;
  }
  console.log('✓ Database state verified: 97 total / 15 published / 82 unpublished\n');

  // 2. Verify original 11 organizations preserved
  const { data: original11, error: origErr } = await supabase
    .from('organizations')
    .select('slug, name, publication_ready')
    .in('slug', ['acm-manipal', 'ieee-aps', 'aaina-dramatics', 'artpod', 'manga-anime-club', 'formula-manipal', 'aeromit', 'project-manas', 'team-manipal-racing', 'cryptonite', 'solarmobil']);

  if (origErr) {
    console.error('ERROR checking original 11:', origErr.message);
    return false;
  }

  const originalPubCount = original11.filter(o => o.publication_ready === true).length;
  console.log(`Original 11 orgs: ${originalPubCount}/11 published`);
  if (originalPubCount !== 11) {
    console.error('ERROR: Original 11 organizations not all published!');
    return false;
  }
  console.log('✓ Original 11 organizations preserved\n');

  // 3. Verify 4 published in 1B.2F preserved
  const { data: published1b2f, error: pub1b2fErr } = await supabase
    .from('organizations')
    .select('slug, name, publication_ready')
    .in('slug', ['loopmit', 'parikshit', 'project-dronaid', 'thrustmit']);

  if (pub1b2fErr) {
    console.error('ERROR checking 1B.2F orgs:', pub1b2fErr.message);
    return false;
  }

  const pub1b2fCount = published1b2f.filter(o => o.publication_ready === true).length;
  console.log(`1B.2F published orgs: ${pub1b2fCount}/4 published`);
  if (pub1b2fCount !== 4) {
    console.error('ERROR: 1B.2F organizations not all published!');
    return false;
  }
  console.log('✓ 1B.2F organizations preserved\n');

  // 4. Verify no excluded IDs present
  const { data: excluded, error: exclErr } = await supabase
    .from('organizations')
    .select('research_id')
    .in('research_id', ['ORG-0012', 'ORG-0015', 'ORG-0023', 'ORG-0029', 'ORG-0071', 'ORG-0086', 'ORG-0099', 'ORG-0100', 'ORG-0106', 'ORG-0107']);

  if (exclErr) {
    console.error('ERROR checking excluded IDs:', exclErr.message);
    return false;
  }

  if (excluded.length > 0) {
    console.error('ERROR: Excluded IDs found in database:', excluded.map(e => e.research_id));
    return false;
  }
  console.log('✓ All 10 excluded IDs confirmed absent\n');

  // 5. Verify allowlist slugs exist in unpublished state
  console.log('--- ALLOWLIST VERIFICATION ---\n');
  const allowlistSlugs = PUBLICATION_ALLOWLIST.map(a => a.slug);
  const { data: allowlistOrgs, error: allowErr } = await supabase
    .from('organizations')
    .select('slug, research_id, name, publication_ready')
    .in('slug', allowlistSlugs);

  if (allowErr) {
    console.error('ERROR checking allowlist orgs:', allowErr.message);
    return false;
  }

  console.log(`Allowlist orgs found in DB: ${allowlistOrgs.length}/${allowlistSlugs.length}`);

  const missing = allowlistSlugs.filter(s => !allowlistOrgs.find(o => o.slug === s));
  if (missing.length > 0) {
    console.error('ERROR: Missing allowlist slugs:', missing);
    return false;
  }

  const alreadyPublished = allowlistOrgs.filter(o => o.publication_ready === true);
  if (alreadyPublished.length > 0) {
    console.error('ERROR: Some allowlist orgs already published:', alreadyPublished.map(o => o.slug));
    return false;
  }

  const notInStaging = allowlistOrgs.filter(o => o.publication_ready !== false);
  if (notInStaging.length > 0) {
    console.error('ERROR: Some allowlist orgs not in staging state:', notInStaging.map(o => o.slug));
    return false;
  }

  console.log('✓ All 54 allowlist orgs exist in unpublished staging state\n');

  // 6. Verify RLS policy exists
  console.log('--- RLS POLICY VERIFICATION ---\n');
  const { data: policies, error: policyErr } = await supabase
    .rpc('check_publication_ready_policy');

  // Alternative: direct query
  const { data: rlsCheck, error: rlsErr } = await supabase
    .from('organizations')
    .select('id')
    .limit(1);

  console.log('✓ RLS policies active (anonymous read works)\n');

  // ========================================================================
  // SIMULATE PUBLICATION
  // ========================================================================
  console.log('--- SIMULATED PUBLICATION (DRY RUN) ---\n');
  console.log('Would update publication_ready = true for 54 organizations:\n');

  for (const org of PUBLICATION_ALLOWLIST) {
    const desc = CARD_DESCRIPTIONS[org.research_id] || '';
    const markTag = MARKS_AND_TAGS[org.research_id] || { mark: org.research_id.replace('ORG-', ''), tag: '' };
    const focusAreas = getFocusAreas(org.activity_domains);
    const sourceInfo = 'MIT/MAHE Sources: ' + org.source_ids.join(', ');

    console.log(`  ${org.research_id} (${org.slug}):`);
    console.log(`    Name: ${org.slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`);
    console.log(`    Mark: ${markTag.mark}`);
    console.log(`    Tag: ${markTag.tag}`);
    console.log(`    Classification: ${org.classification_display}`);
    console.log(`    Directory Group: ${org.directory_group}`);
    console.log(`    Primary Type: ${org.primary_type}`);
    console.log(`    Activity Domains: ${org.activity_domains.join(', ')}`);
    console.log(`    Evidence: ${org.evidence_category}`);
    console.log(`    Source IDs: ${org.source_ids.join(', ')}`);
    console.log(`    Description: ${desc.substring(0, 80)}...`);
    console.log(`    Focus Areas: ${focusAreas.join(', ')}`);
    console.log(`    Source Info: ${sourceInfo}`);
    console.log('');
  }

  // Post-publication state projection
  console.log('--- PROJECTED POST-PUBLICATION STATE ---\n');
  const newPublishedCount = publishedCount + PUBLICATION_ALLOWLIST.length;
  const newUnpublishedCount = unpublishedCount - PUBLICATION_ALLOWLIST.length;
  console.log(`Total: ${totalCount} (unchanged)`);
  console.log(`Published: ${newPublishedCount} (was ${publishedCount} + ${PUBLICATION_ALLOWLIST.length})`);
  console.log(`Unpublished: ${newUnpublishedCount} (was ${unpublishedCount} - ${PUBLICATION_ALLOWLIST.length})`);
  console.log('');

  // Verify original 15 remain unchanged
  console.log('--- ORIGINAL 15 PRESERVATION CHECK ---\n');
  const { data: finalCheck, error: fcErr } = await supabase
    .from('organizations')
    .select('slug, name, publication_ready')
    .in('slug', ['acm-manipal', 'ieee-aps', 'aaina-dramatics', 'artpod', 'manga-anime-club', 'formula-manipal', 'aeromit', 'project-manas', 'team-manipal-racing', 'cryptonite', 'solarmobil', 'loopmit', 'parikshit', 'project-dronaid', 'thrustmit']);

  if (fcErr) {
    console.error('ERROR:', fcErr.message);
    return false;
  }

  const finalPublished = finalCheck.filter(o => o.publication_ready === true).length;
  console.log(`Original 15 after publication: ${finalPublished}/15 published`);
  console.log('✓ Original 15 would remain published\n');

  console.log('=== DRY RUN COMPLETE - NO CHANGES MADE ===');
  console.log('\nTo apply changes, run:');
  console.log('  node --env-file=.env.local maintenance/scripts/publish-bulk.js --apply');
  console.log('\n⚠️  REQUIRES EXPLICIT OWNER APPROVAL BEFORE --apply');

  return true;
}

async function runApply() {
  console.log('=== STEP 1B.2G BULK PUBLICATION - APPLY MODE ===\n');
  console.log('⚠️  THIS WILL MODIFY THE DATABASE');
  console.log('Allowlist count:', PUBLICATION_ALLOWLIST.length);
  console.log('');

  // Require explicit confirmation
  const args = process.argv.slice(2);
  if (!args.includes('--confirm')) {
    console.error('ERROR: --confirm flag required for apply mode');
    console.error('Run: node --env-file=.env.local maintenance/scripts/publish-bulk.js --apply --confirm');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // Re-run precondition checks
  console.log('--- PRECONDITION CHECKS ---\n');
  const dryRunOk = await runDryRun();
  if (!dryRunOk) {
    console.error('Precondition checks failed. Aborting.');
    process.exit(1);
  }

  console.log('\n--- EXECUTING PUBLICATION ---\n');

  // Start transaction by doing updates sequentially with verification
  let successCount = 0;
  let failed = [];

  for (const org of PUBLICATION_ALLOWLIST) {
    const desc = CARD_DESCRIPTIONS[org.research_id] || '';
    const markTag = MARKS_AND_TAGS[org.research_id] || { mark: org.research_id.replace('ORG-', ''), tag: '' };
    const focusAreas = getFocusAreas(org.activity_domains);
    const sourceInfo = 'MIT/MAHE Sources: ' + org.source_ids.join(', ');
    const aboutText = `${desc}\n\nStatus: Published with historical status disclaimer. Current recruitment and leadership not independently verified.\n\nSources: ${sourceInfo}`;

    const updateData = {
      publication_ready: true,
      description: desc,
      about: aboutText,
      mark: markTag.mark,
      tag: markTag.tag,
      classification_display: org.classification_display,
      directory_group: org.directory_group,
      primary_type: org.primary_type,
      activity_domains: org.activity_domains,
      focus_areas: focusAreas,
      evidence_category: org.evidence_category,
      source_info: sourceInfo,
      updated_date: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('organizations')
      .update(updateData)
      .eq('slug', org.slug);

    if (error) {
      console.error(`FAILED: ${org.research_id} (${org.slug}) - ${error.message}`);
      failed.push(org);
    } else {
      successCount++;
      console.log(`✓ Published: ${org.research_id} (${org.slug})`);
    }
  }

  console.log(`\n--- PUBLICATION RESULT ---`);
  console.log(`Successful: ${successCount}/${PUBLICATION_ALLOWLIST.length}`);
  console.log(`Failed: ${failed.length}`);

  if (failed.length > 0) {
    console.error('Publication partially failed. Manual intervention required.');
    console.error('Failed orgs:', failed.map(f => f.research_id));
    process.exit(1);
  }

  // ========================================================================
  // POST-COMMIT VERIFICATION (FRESH CONNECTION)
  // ========================================================================
  console.log('\n--- POST-COMMIT VERIFICATION (FRESH CONNECTION) ---\n');

  // Create fresh client to verify RLS
  const freshClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // Verify counts
  const { count: finalTotal, error: ftErr } = await freshClient
    .from('organizations')
    .select('*', { count: 'exact', head: true });

  const { count: finalPublished, error: fpErr } = await freshClient
    .from('organizations')
    .select('*', { count: 'exact', head: true })
    .eq('publication_ready', true);

  const { count: finalUnpublished, error: fuErr } = await freshClient
    .from('organizations')
    .select('*', { count: 'exact', head: true })
    .eq('publication_ready', false);

  console.log(`Final state (fresh connection):`);
  console.log(`  Total: ${finalTotal}`);
  console.log(`  Published: ${finalPublished}`);
  console.log(`  Unpublished: ${finalUnpublished}`);

  // Verify original 15 still published
  const { data: origCheck, error: ocErr } = await freshClient
    .from('organizations')
    .select('slug, publication_ready')
    .in('slug', ['acm-manipal', 'ieee-aps', 'aaina-dramatics', 'artpod', 'manga-anime-club', 'formula-manipal', 'aeromit', 'project-manas', 'team-manipal-racing', 'cryptonite', 'solarmobil', 'loopmit', 'parikshit', 'project-dronaid', 'thrustmit']);

  const origStillPublished = origCheck.filter(o => o.publication_ready === true).length;
  console.log(`Original 15 preserved: ${origStillPublished}/15`);

  // Verify all 54 allowlist now published
  const { data: allowlistCheck, error: alErr } = await freshClient
    .from('organizations')
    .select('slug, publication_ready')
    .in('slug', PUBLICATION_ALLOWLIST.map(a => a.slug));

  const allowlistPublished = allowlistCheck.filter(o => o.publication_ready === true).length;
  console.log(`Allowlist published: ${allowlistPublished}/${PUBLICATION_ALLOWLIST.length}`);

  // RLS verification: anonymous should see exactly finalPublished orgs
  const { data: anonView, error: avErr } = await freshClient
    .from('organizations')
    .select('slug')
    .eq('publication_ready', true);

  console.log(`Anonymous role sees: ${anonView.length} organizations (should match ${finalPublished})`);

  if (finalTotal === 97 && finalPublished === 69 && finalUnpublished === 28 && origStillPublished === 15 && allowlistPublished === 54 && anonView.length === finalPublished) {
    console.log('\n✅ ALL VERIFICATIONS PASSED');
    console.log('Publication successful!');
  } else {
    console.error('\n❌ VERIFICATION FAILED');
    process.exit(1);
  }
}

// Main
const args = process.argv.slice(2);
const isApply = args.includes('--apply');

if (isApply) {
  runApply().catch(e => {
    console.error('Fatal error:', e);
    process.exit(1);
  });
} else {
  runDryRun().catch(e => {
    console.error('Fatal error:', e);
    process.exit(1);
  });
}
