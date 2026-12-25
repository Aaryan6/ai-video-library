"""AI Video Library CLI helper.

  find  <words...> [--in captions|animations|themes|backgrounds|assets|sfx|music] [--type <type>] [--where speaker|full] [--max 20]
  show  <id>                                 show all metadata and paths for one item
  use   <id> <project folder>                copy item + required fonts, styles, and images into a project
  update [--preview | --refresh-skill]       pull library updates; --preview shows incoming diff, --refresh-skill updates installed skill
  check                                      check for videos, absolute paths, missing files/posters, stale index
  poster <captions/<slug> | animations/components/<pack> | backgrounds/<slug>> [--force]
  build                                      rebuild catalog.json and data.js
"""
from __future__ import annotations

import argparse
import difflib
import io
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time

sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def root() -> pathlib.Path:
    here = pathlib.Path(__file__).resolve()
    saved = here.parents[1] / "library-path.txt"
    saved_path = saved.read_text(encoding="utf-8").strip() if saved.is_file() else None
    candidates = [
        os.environ.get("AI_VIDEO_LIBRARY"),
        saved_path,
        here.parents[2],  # <repo>/skill/scripts/lib.py -> <repo>
        pathlib.Path.cwd(),
        *pathlib.Path.cwd().parents,
        pathlib.Path.home() / "ai-video-library",
    ]
    for c in candidates:
        if c and (pathlib.Path(c) / "catalog.json").exists() and (pathlib.Path(c) / "build.py").exists():
            return pathlib.Path(c).resolve()
    sys.exit("ai-video-library not found; clone to ~/ai-video-library, write its path to skill/library-path.txt, or set AI_VIDEO_LIBRARY")


L = root()
MEDIA = {".mp4", ".mov", ".webm", ".mkv"}


def load() -> dict:
    return json.loads((L / "catalog.json").read_text(encoding="utf-8"))


def all_items(c: dict) -> list[dict]:
    return [i for v in c["sections"].values() for i in v]


def item_path(i: dict) -> str:
    return i.get("path") or i.get("spec") or ""


def resolve_one(q: str) -> dict:
    items = all_items(load())
    matches = [i for i in items if i["id"] == q] or [
        i for i in items if q.lower() in (i["id"].lower(), str(i.get("slug", "")).lower(), i["title"].lower())
    ]
    if len(matches) != 1:
        extra = "".join(f'\n  {i["id"]}  {i["title"]}' for i in matches[:8])
        sys.exit(f'{len(matches)} items match "{q}". Use the exact id from find.' + extra)
    return matches[0]


def cmd_find(a: argparse.Namespace) -> None:
    c = load()
    jobs = {t["id"]: f"{t['label']} {t['search']}" for t in c.get("types", [])}
    caps = {t["id"]: f"{t['label']} {t['search']}" for t in c.get("captionStyles", [])}
    known = caps if a.section == "captions" else jobs if a.section == "animations" else {**caps, **jobs}
    if a.type and a.type not in known:
        sys.exit("Unknown type. Choices: " + ", ".join(known))

    out = []
    words = [w.lower() for w in a.words]
    for i in all_items(c):
        if a.section and i["section"] != a.section:
            continue
        tval = i.get("style") if i["section"] == "captions" else i.get("type")
        if a.type and tval != a.type:
            continue
        if a.where and i.get("where") != a.where:
            continue
        title = i["title"].lower()
        hay = (
            " ".join(str(v) for k, v in i.items() if k not in ("wave", "url", "live", "specText"))
            + " "
            + (caps if i["section"] == "captions" else jobs).get(tval, "")
        ).lower()
        if not all(w in hay for w in words):
            continue
        rank = (-sum(w in title for w in words), i["section"], i["title"])
        out.append((rank, i))

    out.sort(key=lambda x: x[0])
    for _, i in out[: a.max]:
        note = i.get("motion") or i.get("bestFor") or i.get("desc") or i.get("prompt") or ""
        dur = f'{i["dur"]:.1f}s ' if isinstance(i.get("dur"), (int, float)) else ""
        tval = i.get("style") if i["section"] == "captions" else i.get("type") or i.get("category")
        meta = ", ".join(x for x in (tval, i.get("where")) if x)
        meta_s = f"{meta} | " if meta else ""
        print(f'{i["id"]}\n    {i["section"]} | {dur}{i["title"]} | {meta_s}{item_path(i)}')
        if note:
            print(f"    {note[:150]}")
    print(f"\n{len(out)} found" + (f", showing {a.max}" if len(out) > a.max else ""))
    maybe_check_update()


def _git(*args: str, timeout: int = 8) -> subprocess.CompletedProcess | None:
    try:
        return subprocess.run(["git", "-C", str(L), *args], capture_output=True, text=True, timeout=timeout)
    except Exception:
        return None


def maybe_check_update() -> None:
    """Silently check GitHub at most once every 24h without touching the working tree."""
    git_dir = L / ".git"
    if not git_dir.is_dir():
        return
    stamp = git_dir / "avl-update-check.json"
    now = time.time()
    data = {}
    try:
        data = json.loads(stamp.read_text(encoding="utf-8"))
    except Exception:
        pass
    local_r = _git("rev-parse", "HEAD", timeout=3)
    local_sha = local_r.stdout.strip() if local_r and local_r.returncode == 0 else ""
    if not local_sha:
        return

    remote_sha = data.get("remote_sha", "")
    if now - float(data.get("checked_at", 0)) > 86400 or not remote_sha:
        r = _git("ls-remote", "origin", "HEAD", timeout=4)
        if r and r.returncode == 0 and r.stdout.strip():
            remote_sha = r.stdout.strip().split()[0]
            try:
                stamp.write_text(json.dumps({"checked_at": now, "local_sha": local_sha, "remote_sha": remote_sha}), encoding="utf-8")
            except Exception:
                pass

    if remote_sha and remote_sha != local_sha:
        me = pathlib.Path(__file__).resolve().as_posix()
        print(
            f'\nUpdate available: newer items are on GitHub. Ask the user before updating; '
            f'run `python "{me}" update --preview` to inspect incoming changes (including any SKILL.md diff).'
        )


def _upstream_ref() -> str:
    r = _git("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}", timeout=5)
    if r and r.returncode == 0 and r.stdout.strip():
        return r.stdout.strip()
    return "origin/main"


def _print_unified_diff(old_text: str, new_text: str, old_label: str, new_label: str) -> bool:
    lines = list(
        difflib.unified_diff(
            old_text.splitlines(keepends=True),
            new_text.splitlines(keepends=True),
            fromfile=old_label,
            tofile=new_label,
        )
    )
    if not lines:
        return False
    print("".join(lines).rstrip())
    return True


def _skill_diffs_against_installed(repo_skill: pathlib.Path, inst_skill: pathlib.Path) -> list[tuple[str, str, str]]:
    """Return [(rel_path, installed_text, repo_text)] for skill files that differ."""
    diffs = []
    for rel in ("SKILL.md", "scripts/lib.py"):
        src = repo_skill / rel
        dst = inst_skill / rel
        if not src.is_file():
            continue
        new_text = src.read_text(encoding="utf-8", errors="replace")
        old_text = dst.read_text(encoding="utf-8", errors="replace") if dst.is_file() else ""
        if old_text != new_text:
            diffs.append((rel, old_text, new_text))
    return diffs


def cmd_update_preview() -> None:
    """Fetch origin without modifying working tree or installed skill, and show incoming changes + any skill diff."""
    if not (L / ".git").is_dir():
        sys.exit(f"{L} is not a git clone; clone https://github.com/Aaryan6/ai-video-library to enable updates.")
    r = _git("fetch", "origin", timeout=30)
    if not r or r.returncode != 0:
        sys.exit(f"Could not fetch origin in {L}:\n{(r.stderr if r else 'git not available').strip()}")

    up = _upstream_ref()
    log_r = _git("log", "--oneline", f"HEAD..{up}", timeout=10)
    commits = log_r.stdout.strip() if log_r and log_r.returncode == 0 else ""

    here = pathlib.Path(__file__).resolve()
    repo_skill = (L / "skill").resolve()
    inst_skill = here.parents[1]

    if not commits:
        print("Repo is already up to date with", up)
    else:
        print(f"Incoming commits ({up}):\n{commits}\n")
        stat_r = _git("diff", "--stat", f"HEAD..{up}", timeout=10)
        if stat_r and stat_r.returncode == 0 and stat_r.stdout.strip():
            print("Files changed:\n" + stat_r.stdout.strip() + "\n")

    any_skill_diff = False
    for rel in ("SKILL.md", "scripts/lib.py"):
        up_show = _git("show", f"{up}:skill/{rel}", timeout=10)
        if not up_show or up_show.returncode != 0:
            continue
        new_text = up_show.stdout
        cur_file = inst_skill / rel if inst_skill != repo_skill else repo_skill / rel
        old_text = cur_file.read_text(encoding="utf-8", errors="replace") if cur_file.is_file() else ""
        if old_text != new_text:
            if not any_skill_diff:
                print("=== Skill instruction / CLI changes (review before applying) ===")
            any_skill_diff = True
            _print_unified_diff(old_text, new_text, f"installed/{rel}", f"{up}/skill/{rel}")
            print()

    if not any_skill_diff:
        print("No changes to SKILL.md or scripts/lib.py.")
    else:
        me = here.as_posix()
        print("No files were modified. Ask the user to approve before running:")
        print(f'  python "{me}" update                   # pull library items only')
        if inst_skill != repo_skill:
            print(f'  python "{me}" update --refresh-skill   # also apply the SKILL.md / lib.py changes above')


def cmd_update(preview: bool = False, refresh_skill: bool = False) -> None:
    if preview:
        cmd_update_preview()
        return
    if not (L / ".git").is_dir():
        sys.exit(f"{L} is not a git clone; clone https://github.com/Aaryan6/ai-video-library to enable updates.")
    before = {k: len(v) for k, v in load().get("sections", {}).items()}
    before_total = sum(before.values())
    head_before = (_git("rev-parse", "HEAD") or subprocess.CompletedProcess([], 1, "")).stdout.strip()

    status_r = _git("status", "--porcelain")
    status_lines = status_r.stdout.splitlines() if status_r and status_r.returncode == 0 else []
    gen_files = {"catalog.json", "data.js"}
    changed_gen = [l[3:].strip() for l in status_lines if l[3:].strip() in gen_files]
    has_local_untracked = any(l.startswith("?? ") for l in status_lines)
    need_rebuild = bool(changed_gen) or has_local_untracked

    # 1. Reset generated index files so local rebuilds never block git pull
    if changed_gen:
        _git("checkout", "--", *changed_gen)

    # 2. Auto-stash any remaining tracked edits so local customizations are never lost
    stashed = False
    dirty_r = _git("status", "--porcelain", "-uno")
    if dirty_r and dirty_r.returncode == 0 and dirty_r.stdout.strip():
        st = _git("stash", "push", "-m", "ai-video-library auto-backup before update")
        if not st or st.returncode != 0:
            sys.exit("Could not back up local changes before update:\n" + (st.stderr if st else ""))
        stashed = True
        print("Backed up your local edits to git stash before pulling.")

    # 3. Pull latest commits (fast-forward first, rebase if local commits exist)
    r = _git("pull", "--ff-only", timeout=120)
    if not r or r.returncode != 0:
        r = _git("pull", "--rebase", timeout=120)
    if not r or r.returncode != 0:
        err = (r.stderr if r else "git not available").strip()
        if stashed:
            _git("stash", "pop")
        sys.exit(f"Could not pull latest changes in {L}:\n{err}")

    # 4. Re-apply any stashed local edits safely
    stash_conflict = False
    if stashed:
        pop = _git("stash", "pop")
        if not pop or pop.returncode != 0:
            stash_conflict = True
            print("Warning: your local edits had a merge conflict when re-applying.")
            print("Your edits are still safely preserved in `git stash list`. Resolve conflicts or run `git stash show -p`.")

    head_after = (_git("rev-parse", "HEAD") or subprocess.CompletedProcess([], 1, "")).stdout.strip()
    try:
        (L / ".git" / "avl-update-check.json").write_text(
            json.dumps({"checked_at": time.time(), "local_sha": head_after, "remote_sha": head_after}), encoding="utf-8"
        )
    except Exception:
        pass

    # 5. Rebuild catalog.json + data.js if user has local custom items or edits
    if (need_rebuild or stashed) and not stash_conflict:
        b = subprocess.run([sys.executable, str(L / "build.py")], capture_output=True, text=True)
        if b.returncode == 0:
            print("Rebuilt local index to include both upstream and your local items.")

    after = {k: len(v) for k, v in load().get("sections", {}).items()}
    after_total = sum(after.values())
    if head_before == head_after:
        print(f"Already up to date ({after_total} items).")
    else:
        diffs = [f"{after[k] - before.get(k, 0):+d} {k}" for k in after if after[k] != before.get(k, 0)]
        delta = f" ({', '.join(diffs)})" if diffs else ""
        print(f"Updated ai-video-library: {before_total} -> {after_total} items{delta}.")

    # 6. Never silently overwrite an installed skill copy; show the diff unless --refresh-skill was explicitly passed
    here = pathlib.Path(__file__).resolve()
    repo_skill = (L / "skill").resolve()
    inst_skill = here.parents[1]
    if inst_skill != repo_skill and (repo_skill / "SKILL.md").is_file():
        skill_diffs = _skill_diffs_against_installed(repo_skill, inst_skill)
        if not skill_diffs:
            if refresh_skill:
                print(f"Installed skill in {inst_skill.as_posix()} is already up to date.")
        elif refresh_skill:
            for rel, _, _ in skill_diffs:
                dst = inst_skill / rel
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(repo_skill / rel, dst)
            names = ", ".join(rel for rel, _, _ in skill_diffs)
            print(f"Refreshed installed skill ({names}) in {inst_skill.as_posix()}")
        else:
            print("\n=== Pending skill update (NOT applied automatically) ===")
            for rel, old_text, new_text in skill_diffs:
                _print_unified_diff(old_text, new_text, f"installed/{rel}", f"repo/skill/{rel}")
                print()
            me = here.as_posix()
            print("Installed SKILL.md / scripts/lib.py were NOT overwritten.")
            print(f'Review the diff above and run `python "{me}" update --refresh-skill` only if you approve.')
    elif head_before != head_after:
        sk_diff = _git("diff", f"{head_before}..{head_after}", "--", "skill/SKILL.md", "skill/scripts/lib.py", timeout=10)
        if sk_diff and sk_diff.returncode == 0 and sk_diff.stdout.strip():
            print("\n=== Skill files changed in this pull ===")
            print(sk_diff.stdout.strip())


def cmd_show(i: dict) -> None:
    for k, v in i.items():
        if k not in ("wave", "url", "live", "specText") and v not in (None, "", []):
            val = ", ".join(map(str, v)) if isinstance(v, list) else v
            print(f"{k}: {val}")
    if item_path(i):
        print("full path:", (L / item_path(i)).as_posix())
    if i.get("specText"):
        print("\n" + i["specText"])


REF = re.compile(
    r'''(?<=["'(])((?:\.\.?/)*[\w@%. +-]+(?:/[\w@%. +-]+)*\.(?:css|js|woff2|ttf|otf|png|jpe?g|webp|svg|gif|mp3|wav))(?=["')?#])''',
    re.I,
)


def bundle(src: pathlib.Path, dst: pathlib.Path, done: dict) -> None:
    """Copy an HTML page and everything it references; shared files land in <dst>/lib-assets/."""
    out = dst / "lib-assets"

    def copy(f: pathlib.Path, to: pathlib.Path) -> pathlib.Path:
        if f in done:
            return done[f]
        done[f] = to
        to.parent.mkdir(parents=True, exist_ok=True)
        if f.suffix.lower() not in (".html", ".css", ".js") or f.stat().st_size > 400_000 or "vendor" in f.parts:
            shutil.copy2(f, to)
            return to
        s = f.read_text(encoding="utf-8")
        if f.suffix.lower() == ".html":
            s = re.sub(r"[ \t]*<script[^>]*embed\.js[^>]*></script>\s*", "", s)

        def sub(m: re.Match) -> str:
            t = (f.parent / m[1]).resolve()
            if not t.is_file() and f.suffix == ".js":
                t = (src.parent / m[1]).resolve()
            if not t.is_file() or L not in t.parents:
                return m[1]
            return pathlib.PurePath(os.path.relpath(copy(t, out / t.relative_to(L)), to.parent)).as_posix()

        to.write_text(REF.sub(sub, s), encoding="utf-8")
        return to

    copy(src, dst / src.name)


def cmd_use(i: dict, project: str) -> None:
    p = pathlib.Path(project).resolve()
    s = i["section"]
    if L == p or L in p.parents:
        sys.exit("Destination is inside the library; pass an external project folder.")
    src = L / item_path(i)
    if s in ("sfx", "music", "assets"):
        d = p / s
        d.mkdir(parents=True, exist_ok=True)
        name = re.sub(r"[^a-z0-9]+", "-", (i.get("slug") or i["title"]).lower()).strip("-") + src.suffix.lower()
        to = d / name
        shutil.copy2(src, to)
    elif s in ("captions", "animations", "backgrounds"):
        src = L / (i.get("path") or i["live"]["page"])
        d = p / s / (i.get("slug") or src.parent.name)
        bundle(src, d, {})
        to = d / src.name
    elif s == "themes":
        d = p / "theme"
        t = src.parent if src.is_file() else src
        d.mkdir(parents=True, exist_ok=True)
        for f in t.iterdir():
            if f.is_file() and f.name not in ("preview.html", "meta.json"):
                shutil.copy2(f, d / f.name)
            elif f.is_dir() and f.name == "assets":
                shutil.copytree(f, d / "assets", dirs_exist_ok=True)
        css = d / "theme.css"
        to = d
        if css.exists():
            def copy_font(m: re.Match) -> str:
                f = (t / m[1]).resolve()
                if not f.is_file():
                    return m[1]
                (d / "fonts").mkdir(exist_ok=True)
                shutil.copy2(f, d / "fonts" / f.name)
                return "fonts/" + f.name

            css.write_text(
                re.sub(r"((?:\.\./)+[\w./-]+\.(?:woff2|ttf|otf))", copy_font, css.read_text(encoding="utf-8")),
                encoding="utf-8",
            )
    else:
        sys.exit(f"Unsupported section: {s}")
    print("copied to", to.as_posix())


def cmd_check() -> None:
    c = load()
    bad = []
    items = all_items(c)
    for f in L.rglob("*"):
        if not f.is_file() or "__pycache__" in f.parts or ".git" in f.parts:
            continue
        r = f.relative_to(L).as_posix()
        if f.suffix.lower() in MEDIA:
            bad.append(f"video file: {r}")
        if f.suffix.lower() in (".html", ".css") and f.stat().st_size < 3_000_000:
            if re.search(
                r'''(?:src|href)=["'](?:file:|[A-Za-z]:[\\/])|url\(["']?(?:file:|[A-Za-z]:[\\/])''',
                f.read_text(encoding="utf-8", errors="ignore"),
            ):
                bad.append(f"absolute path inside: {r}")

    if "file:///" in (L / "catalog.json").read_text(encoding="utf-8"):
        bad.append("catalog.json contains file:/// links")

    seen = set()
    cstyles = {t["id"] for t in c.get("captionStyles", [])}
    atypes = {t["id"] for t in c.get("types", [])}
    for i in items:
        n = f'{i["section"]} "{i["title"]}"'
        if i["id"] in seen:
            bad.append(f'duplicate id: {i["id"]}')
        seen.add(i["id"])
        if item_path(i) and not (L / item_path(i)).exists():
            bad.append(f"{n}: file missing {item_path(i)}")
        if i["section"] in ("captions", "animations", "backgrounds", "assets") and not i.get("poster"):
            bad.append(f"{n}: missing poster")
        if i["section"] == "themes" and not i.get("previews"):
            bad.append(f"{n}: missing preview images")
        if i["section"] == "captions" and cstyles and i.get("style") not in cstyles:
            bad.append(f'{n}: unknown caption style {i.get("style")}')
        if i["section"] == "animations" and atypes and i.get("type") not in atypes:
            bad.append(f'{n}: unknown animation job {i.get("type")}')

    print(f'{len(items)} items: ' + ", ".join(f"{len(v)} {k}" for k, v in c["sections"].items()) + f' | built {c["built"]}')
    print("\n".join("! " + b for b in bad[:50]) if bad else "no problems found")


def cmd_poster(folder: str, force: bool) -> None:
    from PIL import Image
    from playwright.sync_api import sync_playwright

    P = pathlib.Path(folder)
    P = P if P.is_absolute() or P.exists() else L / folder
    P = P.resolve()
    mf = P / "manifest.json"
    jobs = []
    if mf.exists():
        for c in json.loads(mf.read_text(encoding="utf-8"))["components"]:
            jobs.append((P / c["file"], P / "posters" / f'{c["slug"]}.jpg', c.get("posterAt", c.get("duration", 3) / 2)))
    elif (P / "caption.html").exists() and (P / "meta.json").exists():
        m = json.loads((P / "meta.json").read_text(encoding="utf-8"))
        jobs.append((P / m.get("file", "caption.html"), P / m.get("poster", "poster.jpg"), m.get("posterAt", m.get("duration", 3.2) / 2)))
    elif P.name == "captions" and any(P.glob("*/meta.json")):
        for q in sorted(P.glob("*/meta.json")):
            m = json.loads(q.read_text(encoding="utf-8"))
            jobs.append((q.parent / m.get("file", "caption.html"), q.parent / m.get("poster", "poster.jpg"), m.get("posterAt", m.get("duration", 3.2) / 2)))
    elif (P / "bg.html").exists():
        jobs.append((P / "bg.html", P / "poster.jpg", None))
    else:
        sys.exit("No manifest.json, caption.html, or bg.html found in " + str(P))

    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chrome", args=["--allow-file-access-from-files"])
        g = b.new_page(viewport={"width": 540, "height": 960})
        g.on("pageerror", lambda e: print("  page error:", e))
        g.on("requestfailed", lambda r: print("  missing:", r.url))
        for h, o, t in jobs:
            if o.exists() and not force:
                continue
            g.goto(h.as_uri() + "#play=0", wait_until="load")
            if t is not None:
                g.wait_for_function("document.documentElement.dataset.hfpReady === '1'", timeout=15000)
                g.evaluate("document.fonts.ready")
                g.evaluate(f"window.hfp.seek({t}); 0")
            g.wait_for_timeout(300)
            o.parent.mkdir(exist_ok=True)
            im = Image.open(io.BytesIO(g.screenshot(type="png"))).convert("RGB")
            im.save(o, quality=88)
            print("poster", o.relative_to(L).as_posix() if L in o.parents else o)
        b.close()


def main() -> None:
    p = argparse.ArgumentParser(add_help=False)
    p.add_argument("cmd", nargs="?")
    p.add_argument("words", nargs="*")
    p.add_argument("--in", dest="section")
    p.add_argument("--type")
    p.add_argument("--where", choices=["speaker", "full"])
    p.add_argument("--max", type=int, default=20)
    p.add_argument("--force", action="store_true")
    p.add_argument("--preview", action="store_true")
    p.add_argument("--refresh-skill", action="store_true")
    a = p.parse_args()

    if a.cmd == "find":
        cmd_find(a)
    elif a.cmd == "show" and a.words:
        cmd_show(resolve_one(a.words[0]))
    elif a.cmd == "use" and len(a.words) == 2:
        cmd_use(resolve_one(a.words[0]), a.words[1])
    elif a.cmd == "update":
        cmd_update(preview=a.preview, refresh_skill=a.refresh_skill)
    elif a.cmd == "check":
        cmd_check()
    elif a.cmd == "poster" and a.words:
        cmd_poster(a.words[0], a.force)
    elif a.cmd == "build":
        sys.exit(subprocess.run([sys.executable, str(L / "build.py")], env=dict(os.environ, PYTHONIOENCODING="utf-8")).returncode)
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
