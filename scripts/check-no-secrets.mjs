#!/usr/bin/env node
/**
 * Guard: fail the build if anything that looks like a credential or like
 * personal data is committed.
 *
 * This exists because Brew-master is a public repo with no backend — there is
 * legitimately NO reason for a secret, a key, or a personal identifier to
 * ever appear in it. Anything that trips this is either a mistake or a
 * deliberate leak, and must be caught before it reaches the remote.
 *
 * Run:  node scripts/check-no-secrets.mjs
 * Exit: 0 = clean, 1 = findings
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');

// ---------------------------------------------------------------- patterns
const RULES = [
  // --- credentials ---------------------------------------------------
  { id: 'private-key', sev: 'critical', re: /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/ },
  { id: 'aws-access-key', sev: 'critical', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: 'github-token', sev: 'critical', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/ },
  { id: 'github-pat', sev: 'critical', re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { id: 'stripe-secret', sev: 'critical', re: /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/ },
  { id: 'stripe-test', sev: 'warning', re: /\b(?:sk|rk)_test_[A-Za-z0-9]{16,}\b/ },
  { id: 'google-api-key', sev: 'critical', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: 'slack-token', sev: 'critical', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { id: 'razorpay-key', sev: 'critical', re: /\brzp_live_[A-Za-z0-9]{10,}\b/ },
  { id: 'jwt', sev: 'critical', re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ },
  { id: 'bearer-header', sev: 'critical', re: /authorization\s*[:=]\s*['"]?bearer\s+[A-Za-z0-9._-]{20,}/i },
  { id: 'basic-auth-url', sev: 'critical', re: /https?:\/\/[^\s/:@]+:[^\s/@]+@/ },
  { id: 'npm-token', sev: 'critical', re: /\bnpm_[A-Za-z0-9]{36}\b/ },
  { id: 'firebase-url', sev: 'warning', re: /[A-Za-z0-9-]+\.firebaseio\.com/ },
  { id: 'supabase-url', sev: 'warning', re: /[A-Za-z0-9]+\.supabase\.co/ },

  // --- personal data --------------------------------------------------
  { id: 'pan-card', sev: 'critical', re: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { id: 'aadhaar', sev: 'critical', re: /\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b/ },
  { id: 'indian-mobile', sev: 'warning', re: /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/ },
  { id: 'credit-card', sev: 'critical', re: /\b(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2})[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{2,4}\b/ },
  { id: 'private-email', sev: 'warning', re: /\b[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com|example\.(?:com|org)|noreply\.)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/ },
  { id: 'india-account', sev: 'critical', re: /\b\d{9,18}\b/ },
];

// Files we must never scan (lockfiles contain integrity hashes; the scanner
// itself contains the patterns it is looking for).
const SKIP = new Set(['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock']);
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage', '.next', '.cache']);

// ---------------------------------------------------------------- helpers
function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.github') continue;
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (!SKIP.has(entry.name)) acc.push(full);
  }
  return acc;
}

function isBinary(file) {
  const ext = path.extname(file).toLowerCase();
  if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.ttf', '.zip', '.gz', '.pdf'].includes(ext)) return true;
  return false;
}

// ---------------------------------------------------------------- scan
const findings = [];
const files = walk(ROOT);

for (const file of files) {
  if (isBinary(file)) continue;
  const rel = path.relative(ROOT, file);
  if (rel === path.join('scripts', 'check-no-secrets.mjs')) continue; // self
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    // Ignore obvious placeholders / examples
    if (/^\s*(\/\/|\*|#)/.test(line) && !/-----BEGIN/.test(line)) return;
    for (const rule of RULES) {
      if (rule.re.test(line)) {
        findings.push({ sev: rule.sev, id: rule.id, file: rel, line: i + 1, text: line.trim().slice(0, 110) });
        break;
      }
    }
  });
}

// ------------------------------------------------- tracked-file inventory
let tracked = [];
try {
  tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
} catch {
  /* not a git repo — skip inventory */
}

const trackedSet = new Set(tracked);
const untracked = files
  .map((f) => path.relative(ROOT, f))
  .filter((rel) => tracked.length > 0 && !trackedSet.has(rel) && !rel.startsWith('scripts/check-no-secrets'));

// ---------------------------------------------------------------- report
console.log(`[secrets] scanned ${files.length} files · ${tracked.length} tracked`);

if (untracked.length) {
  console.log(`[secrets] note: ${untracked.length} untracked file(s) present locally (not pushed)`);
}

if (!findings.length) {
  console.log('[secrets] CLEAN — no credentials, keys, or personal identifiers found ✓');
  process.exit(0);
}

const critical = findings.filter((f) => f.sev === 'critical');
console.error(`\n[secrets] ${findings.length} finding(s) — ${critical.length} critical\n`);
for (const f of findings) {
  const tag = f.sev === 'critical' ? 'CRITICAL' : 'warning ';
  console.error(`  [${tag}] ${f.id}  ${f.file}:${f.line}`);
  console.error(`             ${f.text}`);
}
console.error('\n[secrets] Commit nothing until these are removed. Brew-master has no backend — it needs no keys.');
process.exit(1);
