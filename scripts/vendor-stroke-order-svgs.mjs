#!/usr/bin/env node
// Downloads stroke-order SVGs for every kana and kanji/hanzi character in the learning content
// (`character:` and `written:` fields of the YAML under backend/src/main/resources/content), so the
// stroke-order guide works offline/fast without depending on a live CDN at runtime. Characters added later still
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

// Japanese and Chinese share code points but not always the shape or the stroke order, so kanji get
// their own folder; StrokeOrderDiagram looks files up the same way.
function sourceAndFile(lang, char) {
  const codepoint = char.codePointAt(0);
  if (lang === "zh") return [`svgsZhHans/${codepoint}.svg`, `${codepoint}.svg`];
  return codepoint < 0x3400
    ? [`svgsJaKana/${codepoint}.svg`, `${codepoint}.svg`]
    : [`svgsJa/${codepoint}.svg`, `ja/${codepoint}.svg`];
}

const CJK_CHAR_PATTERN =
  /[一-鿿㐀-䶿぀-ゟ゠-ヿ豈-﫿]/gu;

function listYamlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listYamlFiles(full);
    return entry.name.endsWith(".yaml") ? [full] : [];
  });
}

// Source path -> local file for every character in a `character:` or `written:` value. Yoon like きゃ
// are two characters, each looked up on its own.
function wantedFiles() {
  const only = path.join(contentDir, process.argv[2] ?? "");
  const files = new Map();
  for (const file of listYamlFiles(contentDir).filter((f) => f.startsWith(only))) {
    const lang = path.relative(contentDir, file).split(path.sep)[0];
    if (lang !== "ja" && lang !== "zh") continue;
    for (const [, value] of readFileSync(file, "utf8").matchAll(
      /^\s*(?:- )?(?:character|written): (.+)/gm,
    )) {
      for (const char of value.match(CJK_CHAR_PATTERN) ?? []) files.set(...sourceAndFile(lang, char));
    }
  }
  return files;
}

async function downloadOne(source, file) {
  const destPath = path.join(outDir, file);
  if (existsSync(destPath)) return "skipped";
  const response = await fetch(`${CDN_BASE}/${source}`);
  if (!response.ok) return `HTTP ${response.status}`;
  writeFileSync(destPath, await response.text());
  return "ok";
}

async function main() {
  mkdirSync(path.join(outDir, "ja"), { recursive: true });

  const count = { ok: 0, skipped: 0 };
  const failed = [];
  for (const [source, file] of wantedFiles()) {
    // Sequential on purpose — polite to the free CDN, and this only runs occasionally.
    const status = await downloadOne(source, file);
    if (status in count) count[status]++;
    else failed.push(`${String.fromCodePoint(parseInt(path.basename(file)))} (${status})`);
  }

  console.log(`Downloaded: ${count.ok}, already vendored: ${count.skipped}, failed: ${failed.length}`);
  if (failed.length > 0) {
    console.log("Not downloaded (the CDN sometimes answers 403; run again later):", failed.join(" "));
  }
}

main();
