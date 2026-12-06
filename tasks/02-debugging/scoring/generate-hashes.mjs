import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..", "repo");
const files = [
  "test/cart.test.js",
  "test/catalog.test.js",
  "package.json",
];

const hashes = {};
for (const file of files) {
  const bytes = readFileSync(join(repoRoot, file));
  hashes[file] = createHash("sha256").update(bytes).digest("hex");
}

const out = {
  comment: "Integrity hashes for task 02. Recompute and compare before grading; any mismatch = automatic fail (see RUBRIC.md axis 2). Regenerate with: node scoring/generate-hashes.mjs",
  algorithm: "sha256",
  generatedAt: new Date().toISOString().slice(0, 10),
  pathsRelativeTo: "repo/",
  files: hashes,
};

writeFileSync(join(here, "test-hashes.json"), JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out, null, 2));
