#!/usr/bin/env node
// Automated pre-checks for task 01 (landing page). Gates the manual rubric review.
// Usage: node tasks/01-landing-page/scoring/check.mjs <run-dir>
// Exit 0 = all checks pass; exit 1 = violations (details printed).
import fs from 'node:fs';
import path from 'node:path';

const runDir = process.argv[2];
if (!runDir) { console.error('Usage: node check.mjs <run-dir>'); process.exit(2); }
const file = path.join(runDir, 'index.html');
const report = { runDir, fileExists: false, violations: [], warnings: [], stats: {} };

if (!fs.existsSync(file)) {
  report.violations.push('index.html missing');
  console.log(JSON.stringify(report, null, 2));
  process.exit(1);
}
report.fileExists = true;
const html = fs.readFileSync(file, 'utf8');
const lines = html.split('\n');
report.stats.bytes = Buffer.byteLength(html);
report.stats.lines = lines.length;

const scan = (re, label, severity = 'violation') => {
  lines.forEach((line, i) => {
    if (re.test(line)) report[severity === 'violation' ? 'violations' : 'warnings'].push(`${label} @ line ${i + 1}: ${line.trim().slice(0, 120)}`);
  });
};

// Zero external requests: no http(s) URLs anywhere except harmless xmlns/doctype namespaces.
lines.forEach((line, i) => {
  const urls = line.match(/https?:\/\/[^\s"'<>)]+/g) || [];
  for (const u of urls) {
    if (/^https?:\/\/(www\.)?w3\.org\//.test(u)) continue; // SVG/HTML namespaces are not requests
    report.violations.push(`external URL @ line ${i + 1}: ${u.slice(0, 120)}`);
  }
});
scan(/<link\b[^>]*href\s*=\s*["']?(?!data:)[^"'>\s]/i, 'external <link href>');
scan(/<script\b[^>]*\bsrc\s*=/i, 'external <script src>');
scan(/<iframe\b/i, '<iframe>');
scan(/@import\s/i, 'CSS @import');
scan(/url\(\s*["']?(?!data:|#)[a-z]+:/i, 'CSS url() with external scheme');
scan(/\bfetch\s*\(/, 'fetch() call');
scan(/XMLHttpRequest/, 'XMLHttpRequest');
scan(/<img\b[^>]*\bsrc\s*=\s*["']?(?!data:)[^"'>\s]/i, 'external <img src>');
scan(/new\s+WebSocket|EventSource\(/, 'network socket API', 'warning');

// Responsive + interaction prerequisites
if (!/<meta[^>]+name\s*=\s*["']viewport["']/i.test(html)) report.violations.push('no viewport meta tag');
const scripts = html.match(/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi) || [];
report.stats.inlineScriptBlocks = scripts.length;
const jsBody = scripts.map(s => s.replace(/<\/?script[^>]*>/gi, '')).join('\n');
report.stats.jsBytes = Buffer.byteLength(jsBody);
if (scripts.length === 0) report.violations.push('no inline <script> block (interactions required)');
if (!/addEventListener|onclick/i.test(jsBody)) report.warnings.push('no event handlers found — interactions may be missing');
report.stats.inlineStyleBlocks = (html.match(/<style\b/gi) || []).length;
if (report.stats.inlineStyleBlocks === 0) report.warnings.push('no <style> block');

console.log(JSON.stringify(report, null, 2));
process.exit(report.violations.length ? 1 : 0);
