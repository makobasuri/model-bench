#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const LOG_PATH = join(HERE, 'input', 'server.log');
const EVENTS_PATH = join(HERE, 'output', 'events.json');
const CSV_PATH = join(HERE, 'output', 'summary.csv');

const log = readFileSync(LOG_PATH, 'utf8');
const lines = log.split('\n');
// The file ends with a newline, so the last element after split is empty string
// We need to handle this: if the file ends with \n, the last element is ''
// But we should count lines as they appear in the file (1-based)
// Actually, let's check: if the file is "a\nb\n", split gives ["a", "b", ""]
// The validator does: readFileSync(...).split('\n').length - 1 to get line count
// So line count = lines.length - 1 if last element is empty
// But we need to process all actual lines (non-trailing-empty)

// Remove trailing empty string from split if file ends with newline
if (lines[lines.length - 1] === '') {
  lines.pop();
}

const VALID_LEVELS = new Set(['DEBUG', 'INFO', 'WARN', 'ERROR']);
const VALID_SERVICES = new Set(['api', 'auth', 'db', 'worker']);

// Month abbreviation to number (1-based)
const MONTHS = {
  'Jan': 1, 'Feb': 2, 'Mar': 3, 'Apr': 4, 'May': 5, 'Jun': 6,
  'Jul': 7, 'Aug': 8, 'Sep': 9, 'Oct': 10, 'Nov': 11, 'Dec': 12
};

// Regex patterns
// ISO 8601: 2026-11-30T22:14:05+01:00 or 2026-11-30T22:14:05.123+01:00 or 2026-11-30T22:14:05Z
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2})$/;

// Syslog: Nov 30 22:14:05
const SYSLOG_RE = /^([A-Z][a-z]{2})\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})$/;

// Epoch: exactly 10 digits
const EPOCH_RE = /^(\d{10})$/;

function daysInMonth(year, month) {
  // month is 1-based
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function isValidDate(year, month, day, hour, minute, second) {
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  if (hour < 0 || hour > 23) return false;
  if (minute < 0 || minute > 59) return false;
  if (second < 0 || second > 59) return false;
  return true;
}

function parseISO(ts) {
  const m = ISO_RE.exec(ts);
  if (!m) return null;
  const [, yearS, monthS, dayS, hourS, minS, secS, msS, offset] = m;
  const year = +yearS, month = +monthS, day = +dayS;
  const hour = +hourS, min = +minS, sec = +secS;
  const ms = msS ? +msS : 0;
  
  if (!isValidDate(year, month, day, hour, min, sec)) return null;
  
  // Convert to UTC
  let utcMs;
  if (offset === 'Z') {
    utcMs = Date.UTC(year, month - 1, day, hour, min, sec, ms);
  } else {
    // Parse offset
    const sign = offset[0] === '+' ? 1 : -1;
    const offHour = +offset.slice(1, 3);
    const offMin = +offset.slice(4, 6);
    const offsetMs = sign * (offHour * 3600000 + offMin * 60000);
    utcMs = Date.UTC(year, month - 1, day, hour, min, sec, ms) - offsetMs;
  }
  
  return { utcMs, ms };
}

function parseSyslog(ts) {
  const m = SYSLOG_RE.exec(ts);
  if (!m) return null;
  const [, monthAbbr, dayS, hourS, minS, secS] = m;
  const month = MONTHS[monthAbbr];
  if (!month) return null;
  const day = +dayS;
  const hour = +hourS, min = +minS, sec = +secS;
  const year = 2026;
  
  if (!isValidDate(year, month, day, hour, min, sec)) return null;
  
  const utcMs = Date.UTC(year, month - 1, day, hour, min, sec, 0);
  return { utcMs, ms: 0 };
}

function parseEpoch(ts) {
  const m = EPOCH_RE.exec(ts);
  if (!m) return null;
  const epoch = +m[1];
  return { utcMs: epoch * 1000, ms: 0 };
}

function formatTimestamp(utcMs, ms) {
  const d = new Date(utcMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hour = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  const sec = String(d.getUTCSeconds()).padStart(2, '0');
  const msStr = String(ms).padStart(3, '0');
  return `${year}-${month}-${day}T${hour}:${min}:${sec}.${msStr}Z`;
}

function parseTimestamp(token) {
  // Try ISO first
  let result = parseISO(token);
  if (result) return result;
  
  // Try epoch
  result = parseEpoch(token);
  if (result) return result;
  
  return null;
}

// Try to parse a line as an entry
// Returns { timestamp, level, service, message } or null
function parseEntry(line) {
  // Try to find the timestamp at the start
  // ISO format: starts with a digit and contains T
  // Epoch: exactly 10 digits
  // Syslog: starts with 3-letter month abbreviation
  
  let tsResult = null;
  let rest = '';
  
  // Check for syslog format: "Nov 30 22:14:05"
  // This is: Month Day HH:MM:SS
  // The syslog timestamp takes 3 tokens: "Nov", "30", "22:14:05"
  const syslogMatch = /^([A-Z][a-z]{2})\s+(\d{1,2})\s+(\d{2}:\d{2}:\d{2})\s/.exec(line);
  if (syslogMatch) {
    const tsStr = syslogMatch[0].trimEnd();
    tsResult = parseSyslog(tsStr);
    if (tsResult) {
      rest = line.slice(tsStr.length).trimStart();
      // Actually, the syslog timestamp is "Nov 30 22:14:05" and after it there's a space then the rest
      // Let me be more precise
      // The format is: "Nov 30 22:14:05 LEVEL [service] message"
      // After the timestamp, there's a space, then LEVEL
      // So rest should start from after the timestamp
      const afterTs = line.slice(syslogMatch[0].length);
      // syslogMatch[0] includes the trailing space
      rest = afterTs;
    }
  }
  
  if (!tsResult) {
    // Check for ISO format
    // ISO: 2026-11-30T22:14:05+01:00 or 2026-11-30T22:14:05.123+01:00 or 2026-11-30T22:14:05Z
    const isoMatch = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2}))\s/.exec(line);
    if (isoMatch) {
      tsResult = parseISO(isoMatch[1]);
      if (tsResult) {
        rest = line.slice(isoMatch[0].length);
      }
    }
  }
  
  if (!tsResult) {
    // Check for epoch format: exactly 10 digits followed by space
    const epochMatch = /^(\d{10})\s/.exec(line);
    if (epochMatch) {
      tsResult = parseEpoch(epochMatch[1]);
      if (tsResult) {
        rest = line.slice(epochMatch[0].length);
      }
    }
  }
  
  if (!tsResult) return null;
  
  // Now rest should be: "LEVEL [service] message"
  // Parse level
  const levelMatch = /^(DEBUG|INFO|WARN|ERROR)\s/.exec(rest);
  if (!levelMatch) return null;
  const level = levelMatch[1];
  rest = rest.slice(levelMatch[0].length);
  
  // Parse service: [service]
  const serviceMatch = /^\[(api|auth|db|worker)\]\s/.exec(rest);
  if (!serviceMatch) return null;
  const service = serviceMatch[1];
  rest = rest.slice(serviceMatch[0].length);
  
  // Message is the rest, trimmed
  const message = rest.trim();
  if (message.length === 0) return null;
  
  return { tsResult, level, service, message };
}

// Process lines
const events = [];
const seenLines = new Set(); // for deduplication (raw line content)
let duplicatesRemoved = 0;
let malformedSkipped = 0;

let currentError = null; // { event, lineIndex }

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNum = i + 1; // 1-based
  
  // Check if continuation line (starts with space or tab)
  if (line.length > 0 && (line[0] === ' ' || line[0] === '\t')) {
    // Continuation line
    if (currentError) {
      // Add to stack
      const trimmed = line.trim();
      if (trimmed.length > 0) {
        if (currentError.stack === null) {
          currentError.stack = trimmed;
        } else {
          currentError.stack += '\n' + trimmed;
        }
      }
      // If trimmed is empty (whitespace-only continuation), we still skip it
      // Actually, the spec says "a whitespace-only line is never a continuation"
      // But this line starts with space/tab, so it IS a continuation line by the first-char rule
      // Wait, re-reading the spec:
      // "Any line whose first character is a space or a tab is a continuation line"
      // "blank lines and whitespace-only lines (a whitespace-only line is never a continuation, even directly after a stack trace)"
      // So a whitespace-only line is NOT a continuation, even if it starts with space/tab
      // But we already checked that line[0] is space or tab, and the line is not empty
      // A whitespace-only line like "   " starts with space but is whitespace-only
      // The spec says whitespace-only lines are NEVER continuations
      // So we need to check: is this line whitespace-only?
      // If so, it's malformed, not a continuation
      
      // Actually wait, I already handled this above. Let me re-think.
      // The line starts with space or tab. But if it's whitespace-only, it's malformed.
      // Let me fix this logic.
    }
    // If no currentError, this is malformed (orphan continuation)
    // But spec says "do not occur here, but treat them as malformed if you see one"
    continue; // We'll handle this properly below
  }
  
  // Not a continuation line. Finalize any pending error.
  if (currentError) {
    events.push(currentError.event);
    currentError = null;
  }
  
  // Check if blank/whitespace-only
  if (line.trim().length === 0) {
    malformedSkipped++;
    continue;
  }
  
  // Check for deduplication
  if (seenLines.has(line)) {
    duplicatesRemoved++;
    continue;
  }
  
  // Try to parse as entry
  const entry = parseEntry(line);
  if (!entry) {
    malformedSkipped++;
    continue;
  }
  
  // Valid entry
  seenLines.add(line);
  
  const { tsResult, level, service, message } = entry;
  const timestamp = formatTimestamp(tsResult.utcMs, tsResult.ms);
  
  const eventObj = {
    id: lineNum,
    timestamp,
    service,
    level,
    message,
    stack: null,
    source_line: lineNum
  };
  
  if (level === 'ERROR') {
    // This might have continuation lines following
    currentError = { event: eventObj, lineIndex: i };
  } else {
    events.push(eventObj);
  }
}

// Finalize last error if pending
if (currentError) {
  events.push(currentError.event);
  currentError = null;
}

// Wait, I have a bug in my continuation line handling. Let me redo this properly.
// The issue is that I need to properly handle whitespace-only lines as malformed, not continuations.

// Let me rewrite the loop properly.

// Reset and redo
events.length = 0;
seenLines.clear();
duplicatesRemoved = 0;
malformedSkipped = 0;
currentError = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNum = i + 1;
  
  // Check if line is blank/whitespace-only FIRST
  // "blank lines and whitespace-only lines (a whitespace-only line is never a continuation, even directly after a stack trace)"
  if (line.trim().length === 0) {
    // Finalize any pending error
    if (currentError) {
      events.push(currentError.event);
      currentError = null;
    }
    malformedSkipped++;
    continue;
  }
  
  // Check if continuation line (starts with space or tab)
  if (line[0] === ' ' || line[0] === '\t') {
    if (currentError) {
      const trimmed = line.trim();
      if (currentError.event.stack === null) {
        currentError.event.stack = trimmed;
      } else {
        currentError.event.stack += '\n' + trimmed;
      }
    } else {
      // Orphan continuation - malformed
      malformedSkipped++;
    }
    continue;
  }
  
  // Not a continuation line. Finalize any pending error.
  if (currentError) {
    events.push(currentError.event);
    currentError = null;
  }
  
  // Check for deduplication (on the raw line)
  if (seenLines.has(line)) {
    duplicatesRemoved++;
    continue;
  }
  
  // Try to parse as entry
  const entry = parseEntry(line);
  if (!entry) {
    malformedSkipped++;
    continue;
  }
  
  // Valid entry
  seenLines.add(line);
  
  const { tsResult, level, service, message } = entry;
  const timestamp = formatTimestamp(tsResult.utcMs, tsResult.ms);
  
  const eventObj = {
    id: lineNum,
    timestamp,
    service,
    level,
    message,
    stack: null,
    source_line: lineNum
  };
  
  if (level === 'ERROR') {
    currentError = { event: eventObj };
  } else {
    events.push(eventObj);
  }
}

// Finalize last error if pending
if (currentError) {
  events.push(currentError.event);
  currentError = null;
}

// Write events.json
writeFileSync(EVENTS_PATH, JSON.stringify(events, null, 2) + '\n', 'utf8');

// Build summary CSV
const SERVICES = ['api', 'auth', 'db', 'worker'];
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

const counts = {};
for (const s of SERVICES) {
  for (const l of LEVELS) {
    counts[`${s}|${l}`] = 0;
  }
}

for (const ev of events) {
  const key = `${ev.service}|${ev.level}`;
  counts[key] = (counts[key] || 0) + 1;
}

let csv = 'metric,service,level,count\n';

// Per service, per level
for (const s of SERVICES) {
  for (const l of LEVELS) {
    csv += `events,${s},${l},${counts[`${s}|${l}`]}\n`;
  }
}

// Per level ALL
for (const l of LEVELS) {
  let total = 0;
  for (const s of SERVICES) {
    total += counts[`${s}|${l}`];
  }
  csv += `events,ALL,${l},${total}\n`;
}

// ALL ALL
csv += `events,ALL,ALL,${events.length}\n`;

// Duplicates
csv += `duplicates_removed,ALL,ALL,${duplicatesRemoved}\n`;

// Malformed
csv += `malformed_skipped,ALL,ALL,${malformedSkipped}\n`;

writeFileSync(CSV_PATH, csv, 'utf8');

console.log(`Events: ${events.length}`);
console.log(`Duplicates removed: ${duplicatesRemoved}`);
console.log(`Malformed skipped: ${malformedSkipped}`);
