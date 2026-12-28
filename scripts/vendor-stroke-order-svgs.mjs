#!/usr/bin/env node
// Downloads stroke-order SVGs for every kana and kanji/hanzi character in the learning content
// (`character:` fields of the YAML under backend/src/main/resources/content), so the stroke-order
// guide works offline/fast without depending on a live CDN at runtime. Characters added later still
// work via the live fallback fetch in StrokeOrderDiagram; this script is a performance/offline
// optimization for what the content already ships.
//
// Source: AnimCJK (https://github.com/parsimonhi/animCJK) — LGPL (kana, see LGPL.txt next to the
// files) and Arphic Public License (han glyphs).
// Each downloaded file keeps its original license header comment, so re-running this script is
// safe whenever new content is added.
//
// Usage: node scripts/vendor-stroke-order-svgs.mjs [content file or folder, e.g. ja/kana.yaml]

import { readFileSync, readdirSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const contentDir = path.join(repoRoot, "backend/src/main/resources/content");
const outDir = path.join(repoRoot, "frontend/public/stroke-order");

const CDN_BASE = "https://cdn.jsdelivr.net/gh/parsimonhi/animCJK@master";
// Try Chinese hanzi dir, then Japanese kanji dir, then Japanese kana dir — first hit wins.
const SOURCE_DIRS = ["svgsZhHans", "svgsJa", "svgsJaKana"];

const CJK_CHAR_PATTERN =
  /[一-鿿㐀-䶿぀-ゟ゠-ヿ豈-﫿]/gu;

function listYamlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listYamlFiles(full);
    return entry.name.endsWith(".yaml") ? [full] : [];
  });
}

// Every `character:` value in the content YAML (kana, kanji/hanzi). Yoon like きゃ are two
// characters, each looked up on its own.
function extractContentCharacters() {
  const values = new Set();
  const only = path.join(contentDir, process.argv[2] ?? "");
  for (const file of listYamlFiles(contentDir).filter((f) => f.startsWith(only))) {
    for (const match of readFileSync(file, "utf8").matchAll(/^\s*(?:- )?character: (\S+)/gm)) {
      values.add(match[1]);
    }
  }
  return values;
}

function extractCjkCharacters(words) {
  const chars = new Set();
  for (const word of words) {
    for (const char of word.match(CJK_CHAR_PATTERN) ?? []) {
      chars.add(char);
    }
  }
  return chars;
}

async function downloadOne(char) {
  const codepoint = char.codePointAt(0);
  const destPath = path.join(outDir, `${codepoint}.svg`);
  if (existsSync(destPath)) return { char, status: "skipped (already vendored)" };

  for (const dir of SOURCE_DIRS) {
    const url = `${CDN_BASE}/${dir}/${codepoint}.svg`;
    const response = await fetch(url);
    if (response.ok) {
      const svg = await response.text();
      writeFileSync(destPath, svg);
      return { char, status: `ok (${dir})` };
    }
  }
  return { char, status: "MISSING — not found, or the CDN refused" };
}

async function main() {
  mkdirSync(outDir, { recursive: true });

  const values = extractContentCharacters();
  const chars = extractCjkCharacters(values);
  console.log(`Found ${values.size} content characters, ${chars.size} distinct CJK/kana characters.`);

  const results = [];
  for (const char of chars) {
    // Sequential on purpose — polite to the free CDN, and this only runs occasionally.
    results.push(await downloadOne(char));
  }

  const missing = results.filter((r) => r.status.startsWith("MISSING"));
  const ok = results.filter((r) => r.status.startsWith("ok"));
  const skipped = results.filter((r) => r.status.startsWith("skipped"));
  console.log(`Downloaded: ${ok.length}, already vendored: ${skipped.length}, missing: ${missing.length}`);
  if (missing.length > 0) {
    console.log("Not downloaded (the CDN sometimes answers 403; run again later):", missing.map((r) => r.char).join(" "));
  }
}

main();
