#!/usr/bin/env node
// model-bench runner — one isolated, timed, token-logged run of one task on one model.
// Usage: node runner/run.mjs --task 01|02|03 --model <provider/model[#variant]>
//                            [--label <name>] [--timeout <minutes>] [--dry-run]
import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_PATH = process.env.OPENCODE_DB || path.join(os.homedir(), '.local/share/opencode/opencode.db');

const TASKS = {
  '01': '01-landing-page',
  '02': '02-debugging',
  '03': '03-extraction',
  '04': '04-reasoning',
  '05': '05-reasoning-hard',
};

function parseArgs(argv) {
  const args = { timeout: 20, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--task') args.task = argv[++i];
    else if (a === '--model') args.model = argv[++i];
    else if (a === '--label') args.label = argv[++i];
    else if (a === '--agent') args.agent = argv[++i];
    else if (a === '--timeout') args.timeout = Number(argv[++i]);
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return args;
}

function usage() {
  console.log('Usage: node runner/run.mjs --task 01|02|03|04|05 --model <provider/model[#variant]> [--label <name>] [--agent <name>] [--timeout <minutes>] [--dry-run]');
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// Model-facing materials only. RUBRIC.md and scoring/ (answer keys) never enter run dirs.
function copyKit(taskNum, taskDir, runDir) {
  fs.copyFileSync(path.join(taskDir, 'PROMPT.md'), path.join(runDir, 'PROMPT.md'));
  if (taskNum === '02') {
    copyDir(path.join(taskDir, 'repo'), path.join(runDir, 'repo')); // prompt references repo/ subdir
  } else if (taskNum === '03') {
    copyDir(path.join(taskDir, 'input'), path.join(runDir, 'input'));
    copyDir(path.join(taskDir, 'schema'), path.join(runDir, 'schema'));
    fs.copyFileSync(path.join(taskDir, 'validate.mjs'), path.join(runDir, 'validate.mjs'));
  } else if (taskNum === '04') {
    copyDir(path.join(taskDir, 'schema'), path.join(runDir, 'schema')); // PROMPT.md already copied; no input/validate (pure reasoning)
  } else if (taskNum === '05') {
    copyDir(path.join(taskDir, 'schema'), path.join(runDir, 'schema')); // pure reasoning, same as 04
  }
}

function sha256(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function manifest(dir, base = dir) {
  const out = {};
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) Object.assign(out, manifest(p, base));
    else out[path.relative(base, p)] = sha256(p);
  }
  return out;
}

function lookupSession(title, runDir) {
  // Lazy import so --dry-run works even where node:sqlite is unavailable.
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  try {
    let row = db.prepare('SELECT * FROM session_v2 WHERE title = ? ORDER BY time_created DESC LIMIT 1').get(title);
    if (!row) row = db.prepare('SELECT * FROM session_v2 WHERE directory = ? ORDER BY time_created DESC LIMIT 1').get(runDir);
    return row || null;
  } finally {
    db.close();
  }
}

const args = parseArgs(process.argv.slice(2));
if (args.help || !args.task || !args.model) { usage(); process.exit(args.help ? 0 : 1); }
const taskNum = args.task.replace(/^0+/, '').padStart(2, '0');
if (!TASKS[taskNum]) { console.error(`Unknown task: ${args.task} (use 01, 02, 03, 04, or 05)`); process.exit(1); }
const taskName = TASKS[taskNum];
const taskDir = path.join(ROOT, 'tasks', taskName);
if (!fs.existsSync(path.join(taskDir, 'PROMPT.md'))) { console.error(`Task kit incomplete: ${taskDir}/PROMPT.md missing`); process.exit(1); }

const label = args.label || args.model.replace(/[\/#]/g, '-').replace(/[^A-Za-z0-9._-]/g, '_');
const runDir = path.join(ROOT, 'results', taskName, label);
if (fs.existsSync(runDir)) { console.error(`Run dir already exists (refusing to overwrite): ${runDir}\nUse a different --label.`); process.exit(1); }
fs.mkdirSync(runDir, { recursive: true });
copyKit(taskNum, taskDir, runDir);

const nonce = randomUUID();
const title = `bench:${taskNum}:${label}:${nonce.slice(0, 8)}`;
const promptText = `Run-Nonce: ${nonce} (ignore this line)\n\n` + fs.readFileSync(path.join(runDir, 'PROMPT.md'), 'utf8');
const kitManifest = manifest(runDir);

const cmd = ['opencode', 'run', '--model', args.model, '--title', title, '--format', 'json', '--auto'];
if (args.agent) cmd.push('--agent', args.agent);
cmd.push(promptText);
console.log(`task=${taskName} model=${args.model} label=${label}`);
console.log(`runDir=${runDir}`);
console.log(`nonce=${nonce}`);

if (args.dryRun) {
  fs.writeFileSync(path.join(runDir, 'run-meta.json'), JSON.stringify({ dryRun: true, task: taskName, model: args.model, label, nonce, title, kitManifest }, null, 2));
  console.log('DRY RUN — materials prepared, model not invoked. Command would be:');
  console.log(`  opencode run --model ${args.model} --title ${title} --format json --auto '<prompt: PROMPT.md + nonce>'  (cwd=${runDir})`);
  process.exit(0);
}

const started = new Date();
const out = fs.openSync(path.join(runDir, 'opencode-output.json'), 'w');
const err = fs.openSync(path.join(runDir, 'opencode-stderr.log'), 'w');
const child = spawn(cmd[0], cmd.slice(1), { cwd: runDir, stdio: ['ignore', out, err], timeout: args.timeout * 60_000, killSignal: 'SIGTERM' });

child.on('close', (code, signal) => {
  const ended = new Date();
  fs.closeSync(out); fs.closeSync(err);
  let session = null;
  try { session = lookupSession(title, runDir); } catch (e) { console.error(`DB lookup failed: ${e.message}`); }
  const meta = {
    task: taskName, model: args.model, agent: args.agent || null, label, nonce, title,
    startedAt: started.toISOString(), endedAt: ended.toISOString(),
    durationMs: ended - started, timeoutMinutes: args.timeout,
    exitCode: code, signal: signal || null, timedOut: signal === 'SIGTERM',
    sessionID: session?.id || null,
    tokens: session ? {
      input: session.tokens_input, output: session.tokens_output, reasoning: session.tokens_reasoning,
      cacheRead: session.tokens_cache_read, cacheWrite: session.tokens_cache_write,
    } : null,
    kitManifest,
  };
  fs.writeFileSync(path.join(runDir, 'run-meta.json'), JSON.stringify(meta, null, 2));
  fs.appendFileSync(path.join(ROOT, 'results', 'runs.jsonl'), JSON.stringify({
    task: taskName, model: args.model, label, durationMs: meta.durationMs, exitCode: code,
    timedOut: meta.timedOut, tokensOut: meta.tokens?.output ?? null, tokensReas: meta.tokens?.reasoning ?? null,
    tokensCacheRead: meta.tokens?.cacheRead ?? null, sessionID: meta.sessionID, endedAt: meta.endedAt,
  }) + '\n');
  const t = meta.tokens;
  console.log(`\nexit=${code}${signal ? ' signal=' + signal : ''} duration=${(meta.durationMs / 1000).toFixed(1)}s`);
  if (t) console.log(`tokens: in=${t.input} out=${t.output} reas=${t.reasoning} cacheRead=${t.cacheRead} cacheWrite=${t.cacheWrite}`);
  else console.log('tokens: unavailable (session not found in DB)');
  console.log(`meta: ${path.join(runDir, 'run-meta.json')}`);
  process.exit(code ?? 1);
});
