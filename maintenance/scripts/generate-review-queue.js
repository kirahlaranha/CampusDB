#!/usr/bin/env node
/**
 * Generate STEP_1B2E_PROFILE_REVIEW_QUEUE.csv with proper CSV parsing
 */

const fs = require('fs');
const path = require('path');

const INVENTORY_PATH = path.resolve(__dirname, '../data/organizations.json');
const CSV_PATH = path.resolve(__dirname, '../data/import_candidates.csv');
fs.mkdirSync(path.resolve(__dirname, '../reports'), { recursive: true });
const OUTPUT_PATH = path.resolve(__dirname, '../reports/profile-review.csv');

const EXCLUDED_IDS = new Set([
  'ORG-0012', 'ORG-0015', 'ORG-0023', 'ORG-0029', 'ORG-0071',
  'ORG-0086', 'ORG-0099', 'ORG-0100', 'ORG-0106', 'ORG-0107'
]);

// Proper CSV parser that handles quoted fields
function parseCSV(content) {
  const fields = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (char === '"') {
      if (inQuotes && content[i+1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else if (char === '\n' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  if (current) fields.push(current);
  return fields;
}

// Read and parse source CSV
const csvContent = fs.readFileSync(CSV_PATH, 'utf8');
const csvLines = csvContent.trim().split('\n');
const importHeader = parseCSV(csvLines[0]);

const importRecords = {};
for (let i = 1; i < csvLines.length; i++) {
  const parts = parseCSV(csvLines[i]);
  const record = {};
  importHeader.forEach((h, j) => record[h] = parts[j] || '');
  importRecords[record.master_id] = record;
}

// Read inventory
const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, 'utf8'));

// Build allowlist: new candidates only (alreadyInCampusDB === false) minus excluded
const allNewCandidates = inventory.organizations.filter(r => !r.alreadyInCampusDB);
const allowlist = allNewCandidates.filter(rec => !EXCLUDED_IDS.has(rec.id));

// Prepare output records with exact 15 columns
const outputRecords = [];
for (const rec of allowlist) {
  const csv = importRecords[rec.id] || {};

  // Map evidence category to exact CHECK constraint values
  let evidenceCategory = csv.evidence_category || rec.evidence?.category || '';
  const EVIDENCE_MAP = {
    'A — Recent official MIT/MAHE': 'A — Recent official MIT/MAHE',
    'B — Historical official MIT/MAHE': 'B — Historical official MIT/MAHE',
    'C — Secondary': 'C — Secondary',
    'D — Secondary corroboration': 'D — Secondary corroboration',
    'E — Weak or conflicting evidence': 'E — Weak or conflicting evidence',
    'Historically documented; recent activity not independently established': 'B — Historical official MIT/MAHE'
  };
  evidenceCategory = EVIDENCE_MAP[evidenceCategory] || evidenceCategory;

  outputRecords.push({
    master_id: rec.id,
    name: rec.name,
    slug: csv.slug || rec.suggestedSlug || '',
    directory_group: csv.directory_group || rec.classification?.directoryGroup || '',
    subcategory: csv.subcategory || rec.classification?.directorySubcategory || '',
    primary_type: csv.primary_type || rec.classification?.primaryType || '',
    activity_domains: csv.activity_domains || (rec.classification?.domains?.join('; ') || ''),
    evidence_category: evidenceCategory,
    card_description_draft: csv.card_description_draft || rec.profile?.cardDescriptionDraft || '',
    source_ids: csv.source_ids || rec.evidence?.sourceIds?.join('; ') || '',
    current_activity_uncertainty: rec.evidence?.activityDisplay || '',
    content_gaps: rec.profile?.informationGaps || '',
    recommended_content_improvements: rec.review?.recommendation || csv.publication_recommendation || '',
    publication_recommendation: rec.review?.recommendation || '',
    review_priority: rec.review?.priorReviewPriority || csv.review_priority || 'Low'
  });
}

// Write CSV with proper escaping
function escapeField(field) {
  if (field === null || field === undefined) return '';
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

const header = ['master_id','name','slug','directory_group','subcategory','primary_type','activity_domains','evidence_category','card_description_draft','source_ids','current_activity_uncertainty','content_gaps','recommended_content_improvements','publication_recommendation','review_priority'];

const outputLines = [header.join(',')];
for (const r of outputRecords) {
  outputLines.push(header.map(h => escapeField(r[h])).join(','));
}

fs.writeFileSync(OUTPUT_PATH, outputLines.join('\n'));

// Validation
const groupCounts = { 'Technical Clubs': 0, 'Non-Technical Clubs': 0, 'Major Student Projects': 0 };
const evidenceCounts = { A: 0, B: 0, C: 0, D: 0, E: 0 };
const ids = new Set();

for (const r of outputRecords) {
  if (groupCounts[r.directory_group] !== undefined) groupCounts[r.directory_group]++;
  const ev = r.evidence_category;
  if (ev.startsWith('A')) evidenceCounts.A++;
  else if (ev.startsWith('B')) evidenceCounts.B++;
  else if (ev.startsWith('C')) evidenceCounts.C++;
  else if (ev.startsWith('D')) evidenceCounts.D++;
  else if (ev.startsWith('E')) evidenceCounts.E++;
  ids.add(r.master_id);
}

console.log(`Generated ${outputRecords.length} records`);
console.log(`Groups: Tech=${groupCounts['Technical Clubs']}, Non-Tech=${groupCounts['Non-Technical Clubs']}, Major=${groupCounts['Major Student Projects']}`);
console.log(`Evidence: A=${evidenceCounts.A}, B=${evidenceCounts.B}, C=${evidenceCounts.C}, D=${evidenceCounts.D}, E=${evidenceCounts.E}`);

// Validate
if (outputRecords.length !== 86) throw new Error(`Count mismatch: ${outputRecords.length}`);
if (groupCounts['Technical Clubs'] !== 33) throw new Error(`Tech count: ${groupCounts['Technical Clubs']}`);
if (groupCounts['Non-Technical Clubs'] !== 35) throw new Error(`Non-Tech count: ${groupCounts['Non-Technical Clubs']}`);
if (groupCounts['Major Student Projects'] !== 18) throw new Error(`Major count: ${groupCounts['Major Student Projects']}`);
if (evidenceCounts.A !== 19) throw new Error(`A count: ${evidenceCounts.A}`);
if (evidenceCounts.B !== 54) throw new Error(`B count: ${evidenceCounts.B}`);
if (evidenceCounts.D !== 13) throw new Error(`D count: ${evidenceCounts.D}`);
if (evidenceCounts.E !== 0) throw new Error(`E count: ${evidenceCounts.E}`);
if (ids.size !== 86) throw new Error(`Duplicate IDs`);

// Check excluded IDs not present
for (const ex of EXCLUDED_IDS) {
  if (ids.has(ex)) throw new Error(`Excluded ID present: ${ex}`);
}

console.log('All validations passed');
