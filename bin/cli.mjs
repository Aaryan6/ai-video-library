#!/usr/bin/env node
/**
 * Zero-clone registry CLI for AI Video Library.
 * Reads catalog.json over HTTP and downloads only the requested item
 * plus its referenced fonts, CSS, JS, and images into your project.
 *
 * Usage:
 *   ai-video-library find [words...] [--in section] [--type type] [--where speaker|full] [--aspect 9:16|16:9] [--max 20]
 *   ai-video-library show <id>
 *   ai-video-library add <id> [project-dir]      (alias: use)
 *   ai-video-library list [section]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import posix from "node:path/posix";

const GITHUB_REPO = "Aaryan6/ai-video-library";
const GITHUB_BRANCH = "main";
const CUSTOM_REMOTE_BASE = process.env.AI_VIDEO_LIBRARY_URL?.trim()
  ? process.env.AI_VIDEO_LIBRARY_URL.trim().replace(/\/?$/, "/")
  : null;
const BASE_URLS = [
  CUSTOM_REMOTE_BASE,
  "https://video.byap.dev/",
  "https://aaryan6.github.io/ai-video-library/",
  `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/`,
].filter(Boolean);

const CACHE_DIR = path.join(os.homedir(), ".cache", "ai-video-library");
const CACHE_FILE = path.join(CACHE_DIR, "catalog.json");
const CACHE_META = path.join(CACHE_DIR, "catalog.meta.json");
const CACHE_TTL_MS = 60 * 60 * 1000;
const SHA_RE = /^[0-9a-f]{40}$/;
let pinnedSha = null;

const REF_RE =
  /(?<=["'(])((?:\.\.?\/)*[\w@%. +-]+(?:\/[\w@%. +-]+)*\.(?:css|js|woff2|ttf|otf|png|jpe?g|webp|svg|gif|mp3|wav))(?=["')?#])/gi;

function usage() {
  console.log(`AI Video Library — zero-clone CLI

Usage:
  ai-video-library find [words...] [--in captions|animations|themes|backgrounds|assets|sfx|music|starters] [--type <type>] [--where speaker|full] [--aspect 9:16|16:9] [--max 20]
  ai-video-library show <id>
  ai-video-library add <id> [project-dir]
  ai-video-library list [section]

Options:
  --refresh    Bypass 1h local catalog cache
  --help, -h   Show this help

Examples:
  ai-video-library find pill --in captions
  ai-video-library add cap-amber-skewed-glow ./my-video
  ai-video-library add sfx-whoosh-clean ./my-video`);
}

function encodeRel(rel) {
  return rel
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function pinnedBase(sha) {
  return `https://raw.githubusercontent.com/${GITHUB_REPO}/${sha}/`;
}

async function resolveRemoteSha() {
  if (CUSTOM_REMOTE_BASE) return null;
  // 1. Git smart HTTP ref advertisement (no GitHub API rate limit)
  try {
    const res = await fetch(
      `https://github.com/${GITHUB_REPO}.git/info/refs?service=git-upload-pack`,
      { headers: { "User-Agent": "ai-video-library-cli" } }
    );
    if (res.ok) {
      const body = await res.text();
      const m = body.match(new RegExp(`([0-9a-f]{40}) refs/heads/${GITHUB_BRANCH}(?:\\0|\\s|$)`));
      if (m) return m[1];
    }
  } catch {}
  // 2. Fallback to GitHub REST API
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/commits/${GITHUB_BRANCH}`,
      { headers: { "User-Agent": "ai-video-library-cli", Accept: "application/vnd.github.sha" } }
    );
    if (res.ok) {
      const sha = (await res.text()).trim();
      if (SHA_RE.test(sha)) return sha;
    }
  } catch {}
  return null;
}

async function fetchBytes(relPath, sha) {
  let lastErr;
  const useSha = sha !== undefined ? sha : pinnedSha;
  const bases = useSha && !CUSTOM_REMOTE_BASE ? [pinnedBase(useSha)] : BASE_URLS;
  for (const base of bases) {
    const url = base + encodeRel(relPath);
    try {
      const res = await fetch(url, { headers: { "User-Agent": "ai-video-library-cli" } });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      lastErr = new Error(`${res.status} ${res.statusText} for ${url}`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error(`Failed to fetch ${relPath}`);
}

async function loadCatalog(refresh = false) {
  if (!refresh && fs.existsSync(CACHE_FILE) && fs.existsSync(CACHE_META)) {
    try {
      const meta = JSON.parse(fs.readFileSync(CACHE_META, "utf8"));
      const ageMs = Date.now() - Number(meta.fetched_at || 0) * 1000;
      const shaOk = Boolean(CUSTOM_REMOTE_BASE) || (typeof meta.sha === "string" && SHA_RE.test(meta.sha));
      if (meta.custom_base === CUSTOM_REMOTE_BASE && ageMs < CACHE_TTL_MS && shaOk) {
        const data = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
        pinnedSha = CUSTOM_REMOTE_BASE ? null : meta.sha;
        return data;
      }
    } catch {
      // fall through and re-fetch
    }
  }
  const sha = await resolveRemoteSha();
  const buf = await fetchBytes("catalog.json", sha);
  pinnedSha = CUSTOM_REMOTE_BASE ? null : sha;
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(CACHE_FILE, buf);
  fs.writeFileSync(
    CACHE_META,
    JSON.stringify({ sha: pinnedSha, fetched_at: Date.now() / 1000, custom_base: CUSTOM_REMOTE_BASE })
  );
  return JSON.parse(buf.toString("utf8"));
}

function allItems(cat) {
  return Object.values(cat.sections || {}).flat();
}

function itemPath(it) {
  return it.path || it.spec || "";
}

function resolveOne(cat, q) {
  const items = allItems(cat);
  const ql = q.toLowerCase();
  let matches = items.filter((i) => i.id === q);
  if (!matches.length) {
    matches = items.filter((i) =>
      [i.id, i.slug || "", i.title || ""].some((v) => v.toLowerCase() === ql)
    );
  }
  if (matches.length !== 1) {
    const extra = matches
      .slice(0, 8)
      .map((i) => `\n  ${i.id}  ${i.title}`)
      .join("");
    console.error(`${matches.length} items match "${q}". Use the exact id from find.${extra}`);
    process.exit(1);
  }
  return matches[0];
}

function parseArgs(argv) {
  const flags = { max: 20, refresh: false };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--in") flags.section = argv[++i];
    else if (a === "--type") flags.type = argv[++i];
    else if (a === "--where") flags.where = argv[++i];
    else if (a === "--aspect") flags.aspect = argv[++i];
    else if (a === "--max") flags.max = Number(argv[++i]) || 20;
    else if (a === "--refresh") flags.refresh = true;
    else if (a === "--help" || a === "-h") flags.help = true;
    else pos.push(a);
  }
  return { cmd: pos[0], args: pos.slice(1), flags };
}

function cmdFind(cat, words, flags) {
  const jobs = Object.fromEntries((cat.types || []).map((t) => [t.id, `${t.label} ${t.search}`]));
  const caps = Object.fromEntries((cat.captionStyles || []).map((t) => [t.id, `${t.label} ${t.search}`]));
  const known = flags.section === "captions" ? caps : flags.section === "animations" ? jobs : { ...caps, ...jobs };
  if (flags.type && !known[flags.type]) {
    console.error("Unknown type. Choices: " + Object.keys(known).join(", "));
    process.exit(1);
  }

  const ws = words.map((w) => w.toLowerCase());
  const out = [];
  for (const i of allItems(cat)) {
    if (flags.section && i.section !== flags.section) continue;
    const tval = i.section === "captions" ? i.style : i.type;
    if (flags.type && tval !== flags.type) continue;
    if (flags.where && i.where !== flags.where) continue;
    if (flags.aspect && !String(i.aspect || "").startsWith(flags.aspect)) continue;
    const title = (i.title || "").toLowerCase();
    const hay = (
      Object.entries(i)
        .filter(([k]) => !["wave", "url", "live", "specText", "files"].includes(k))
        .map(([, v]) => String(v))
        .join(" ") +
      " " +
      ((i.section === "captions" ? caps : jobs)[tval] || "")
    ).toLowerCase();
    if (!ws.every((w) => hay.includes(w))) continue;
    const hits = ws.reduce((n, w) => n + (title.includes(w) ? 1 : 0), 0);
    out.push({ rank: [-hits, i.section, i.title], i });
  }
  out.sort((a, b) =>
    a.rank[0] - b.rank[0] ||
    a.rank[1].localeCompare(b.rank[1]) ||
    a.rank[2].localeCompare(b.rank[2])
  );

  for (const { i } of out.slice(0, flags.max)) {
    const note = i.motion || i.bestFor || i.desc || i.prompt || "";
    const dur = typeof i.dur === "number" ? `${i.dur.toFixed(1)}s ` : "";
    const tval = i.section === "captions" ? i.style : i.type || i.category;
    const meta = [tval, i.where, i.aspect === "16:9" ? "16:9" : null].filter(Boolean).join(", ");
    console.log(`${i.id}\n    ${i.section} | ${dur}${i.title} | ${meta ? meta + " | " : ""}${i.pro ? "Coming soon, code not included" : itemPath(i)}`);
    if (note) console.log(`    ${note.slice(0, 150)}`);
  }
  console.log(`\n${out.length} found${out.length > flags.max ? `, showing ${flags.max}` : ""}`);
}

function cmdShow(it) {
  for (const [k, v] of Object.entries(it)) {
    if (["wave", "url", "live", "specText", "files"].includes(k)) continue;
    if (v == null || v === "" || (Array.isArray(v) && !v.length)) continue;
    console.log(`${k}: ${Array.isArray(v) ? v.join(", ") : v}`);
  }
  if (itemPath(it)) {
    const base = pinnedSha && !CUSTOM_REMOTE_BASE ? pinnedBase(pinnedSha) : BASE_URLS[0];
    console.log(`remote url: ${base}${encodeRel(itemPath(it))}`);
    if (pinnedSha && !CUSTOM_REMOTE_BASE) {
      console.log(`pinned commit: ${pinnedSha.slice(0, 7)}`);
    }
  }
  if (it.specText) console.log("\n" + it.specText);
}

async function bundleRemote(srcRel, dstDir) {
  const outRoot = path.join(dstDir, "lib-assets");
  const done = new Map();
  let fileCount = 0;

  async function copyRel(relPath, localDest) {
    const norm = posix.normalize(relPath);
    if (done.has(norm)) return done.get(norm);
    done.set(norm, localDest);
    fs.mkdirSync(path.dirname(localDest), { recursive: true });

    const buf = await fetchBytes(norm);
    fileCount++;
    const ext = posix.extname(norm).toLowerCase();
    const isVendor = norm.split("/").includes("vendor");
    if (![".html", ".css", ".js"].includes(ext) || buf.length > 400_000 || isVendor) {
      fs.writeFileSync(localDest, buf);
      return localDest;
    }

    let text = buf.toString("utf8");
    if (ext === ".html") {
      text = text.replace(/[ \t]*<script[^>]*embed\.js[^>]*><\/script>\s*/g, "");
    }

    const matches = [...text.matchAll(REF_RE)];
    const replacements = new Map();
    const baseDir = posix.dirname(norm);
    const srcDir = posix.dirname(srcRel);

    for (const m of matches) {
      const ref = m[1];
      if (replacements.has(ref)) continue;
      if (/^(?:https?:|data:|\/\/)/i.test(ref)) continue;

      let targetRel = posix.normalize(posix.join(baseDir, ref));
      if (targetRel.startsWith("..")) continue;

      let destPath = path.join(outRoot, ...targetRel.split("/"));
      try {
        await copyRel(targetRel, destPath);
      } catch {
        if (ext === ".js") {
          const altRel = posix.normalize(posix.join(srcDir, ref));
          if (!altRel.startsWith("..")) {
            destPath = path.join(outRoot, ...altRel.split("/"));
            try {
              await copyRel(altRel, destPath);
              targetRel = altRel;
            } catch {
              continue;
            }
          } else {
            continue;
          }
        } else {
          continue;
        }
      }

      const relFromFile = path
        .relative(path.dirname(localDest), destPath)
        .split(path.sep)
        .join("/");
      replacements.set(ref, relFromFile);
    }

    if (replacements.size) {
      text = text.replace(REF_RE, (m) => replacements.get(m) ?? m);
    }
    fs.writeFileSync(localDest, text, "utf8");
    return localDest;
  }

  const entryDest = path.join(dstDir, posix.basename(srcRel));
  await copyRel(srcRel, entryDest);
  return { entryDest, fileCount };
}

async function cmdAdd(it, projectDir) {
  const proj = path.resolve(projectDir || ".");
  const sec = it.section;

  if (["sfx", "music", "assets"].includes(sec)) {
    const rel = itemPath(it);
    const dir = path.join(proj, sec);
    fs.mkdirSync(dir, { recursive: true });
    const slug = (it.slug || it.title || "item")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const to = path.join(dir, slug + posix.extname(rel).toLowerCase());
    fs.writeFileSync(to, await fetchBytes(rel));
    console.log("downloaded to", to.split(path.sep).join("/"));
    return;
  }

  if (it.pro) {
    console.error(`"${it.title}" is coming soon. Its code is not in the library yet, so there is nothing to copy. See https://video.byap.dev/#sec=themes`);
    process.exitCode = 1;
    return;
  }

  if (["captions", "animations", "backgrounds", "starters"].includes(sec)) {
    const rel = it.path || it.live?.page;
    const slug = it.slug || posix.basename(posix.dirname(rel));
    const dir = path.join(proj, sec, slug);
    const { entryDest, fileCount } = await bundleRemote(rel, dir);
    console.log(`downloaded ${fileCount} files to ${entryDest.split(path.sep).join("/")}`);
    return;
  }

  if (sec === "themes") {
    const dir = path.join(proj, "theme");
    fs.mkdirSync(dir, { recursive: true });
    const themeRoot = posix.dirname(it.spec || it.path);
    const files = (it.files && it.files.length)
      ? it.files
      : [it.spec, it.css].filter(Boolean);

    let n = 0;
    for (const rel of files) {
      const sub = posix.relative(themeRoot, rel);
      const dest = path.join(dir, ...sub.split("/"));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const buf = await fetchBytes(rel);
      n++;
      if (posix.basename(rel) === "theme.css") {
        let css = buf.toString("utf8");
        const fontRe = /((?:\.\.\/)+[\w./-]+\.(?:woff2|ttf|otf))/gi;
        const fontMatches = [...css.matchAll(fontRe)];
        const fontMap = new Map();
        for (const m of fontMatches) {
          const ref = m[1];
          if (fontMap.has(ref)) continue;
          const fontRel = posix.normalize(posix.join(themeRoot, ref));
          if (fontRel.startsWith("..")) continue;
          const fontName = posix.basename(fontRel);
          const fontDir = path.join(dir, "fonts");
          fs.mkdirSync(fontDir, { recursive: true });
          try {
            fs.writeFileSync(path.join(fontDir, fontName), await fetchBytes(fontRel));
            n++;
            fontMap.set(ref, "fonts/" + fontName);
          } catch {
            // keep original ref if missing
          }
        }
        if (fontMap.size) css = css.replace(fontRe, (m) => fontMap.get(m) ?? m);
        fs.writeFileSync(dest, css, "utf8");
      } else {
        fs.writeFileSync(dest, buf);
      }
    }
    console.log(`downloaded ${n} theme files to ${dir.split(path.sep).join("/")}`);
    return;
  }

  console.error(`Unsupported section: ${sec}`);
  process.exit(1);
}

async function main() {
  const { cmd, args, flags } = parseArgs(process.argv.slice(2));
  if (!cmd || flags.help) {
    usage();
    return;
  }

  const cat = await loadCatalog(flags.refresh);

  if (cmd === "find") {
    cmdFind(cat, args, flags);
  } else if (cmd === "list") {
    const sec = args[0] || flags.section;
    if (!sec) {
      for (const [k, v] of Object.entries(cat.sections || {})) {
        console.log(`${k.padEnd(14)} ${v.length}`);
      }
    } else {
      cmdFind(cat, [], { ...flags, section: sec, max: 500 });
    }
  } else if (cmd === "show" && args[0]) {
    cmdShow(resolveOne(cat, args[0]));
  } else if ((cmd === "add" || cmd === "use") && args[0]) {
    await cmdAdd(resolveOne(cat, args[0]), args[1] || ".");
  } else {
    usage();
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Error:", err.message || err);
  process.exit(1);
});
