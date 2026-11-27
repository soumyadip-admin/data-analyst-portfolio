"""Write data/projects.json from whatever is on GitHub right now.

The point of this file is that the portfolio updates itself. Push a new
repository and it appears here the same night, with its description, its
language, its live URL and its own screenshot, without anybody editing HTML.

Opt-out rather than opt-in. Every public repository shows up by default,
because a portfolio that needs you to remember to add things is a portfolio
that goes stale. Two topics change that:

    hide        keep this repository off the site
    featured    put it first

Everything else is read from the API: name, description, language, homepage,
stars, when it was created and when it was last pushed. The first real
sentence of the README becomes the blurb when a repository has no
description, and docs/screenshot.jpg - the convention monsoon-to-plate
already follows - becomes the card image when one exists.

    python tools/build_projects.py            write data/projects.json
    python tools/build_projects.py --check    exit 1 if it is out of date

GITHUB_TOKEN is used if present, purely for the rate limit: 5,000 requests an
hour instead of 60. The script works without one, which is how it runs on a
laptop.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

USER = os.environ.get("PORTFOLIO_USER", "soumyadip-admin")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "projects.json"
API = "https://api.github.com"

# This repository is the site itself. It is not a project.
ALWAYS_HIDE = {"data-analyst-portfolio", USER}

# Where a screenshot might live, in the order worth trying. The first two are
# what monsoon-to-plate already uses, so that one works with no changes.
SHOT_PATHS = ["docs/screenshot.jpg", "docs/screenshot.png",
              "docs/cover.jpg", "docs/cover.png",
              "web/og.png", "assets/screenshot.png", "screenshot.png"]


def api(path, accept="application/vnd.github+json"):
    req = urllib.request.Request(
        path if path.startswith("http") else API + path,
        headers={"Accept": accept, "User-Agent": f"{USER}-portfolio"})
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=60) as r:
        body = r.read()
    return body if accept.startswith("application/vnd.github.raw") else json.loads(body)


def first_sentence(markdown):
    """The first real sentence of a README, for repositories with no description.

    Skips the title, the badges, the images and the blank lines, which is
    most of what the top of a README is.
    """
    for line in markdown.splitlines():
        line = line.strip()
        if (not line or line.startswith(("#", ">", "|", "-", "*", "!", "<", "```"))
                or line.startswith("[!")):
            continue
        line = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", line)   # links to their text
        line = re.sub(r"[*_`]", "", line)
        if len(line) > 25:
            return line[:300]
    return ""


def screenshot_for(repo, branch):
    """The first screenshot path that actually exists, as a raw URL."""
    for p in SHOT_PATHS:
        url = f"https://raw.githubusercontent.com/{USER}/{repo}/{branch}/{p}"
        try:
            req = urllib.request.Request(url, method="HEAD",
                                         headers={"User-Agent": f"{USER}-portfolio"})
            with urllib.request.urlopen(req, timeout=30) as r:
                if r.status == 200:
                    return url
        except Exception:                                      # noqa: BLE001
            continue
    return None


def collect():
    repos = []
    page = 1
    while True:
        batch = api(f"/users/{USER}/repos?per_page=100&page={page}&sort=pushed")
        if not batch:
            break
        repos += batch
        page += 1
        if len(batch) < 100:
            break

    out = []
    for r in repos:
        topics = [t.lower() for t in r.get("topics", [])]
        if r["name"] in ALWAYS_HIDE or r.get("fork") or r.get("archived"):
            continue
        if "hide" in topics:
            continue

        blurb = (r.get("description") or "").strip()
        if not blurb:
            try:
                raw = api(f"/repos/{USER}/{r['name']}/readme",
                          accept="application/vnd.github.raw+json")
                blurb = first_sentence(raw.decode("utf-8", "replace"))
            except Exception:                                  # noqa: BLE001
                blurb = ""

        out.append({
            "name": r["name"],
            "title": r["name"].replace("-", " ").replace("_", " ").title(),
            "blurb": blurb,
            "language": r.get("language"),
            "topics": [t for t in topics if t not in ("hide", "featured")],
            "repo": r["html_url"],
            "live": (r.get("homepage") or "").strip() or None,
            "stars": r.get("stargazers_count", 0),
            "created": r["created_at"][:10],
            "updated": r["pushed_at"][:10],
            "featured": "featured" in topics,
            "image": screenshot_for(r["name"], r.get("default_branch", "main")),
        })

    # Featured first, then most recently worked on. Within the site this is
    # the order you travel through the world, so it is the order that matters.
    out.sort(key=lambda p: (not p["featured"], p["updated"]), reverse=False)
    out.sort(key=lambda p: (p["featured"], p["updated"]), reverse=True)
    return out


def build():
    projects = collect()
    return {
        "user": USER,
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "count": len(projects),
        "projects": projects,
    }


def main():
    fresh = build()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    new = json.dumps(fresh, indent=2, ensure_ascii=False) + "\n"

    if "--check" in sys.argv:
        old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        # `generated` moves every day on its own; compare the rest.
        strip = lambda s: re.sub(r'"generated": "[^"]*",\n', "", s)   # noqa: E731
        if strip(old) != strip(new):
            print("projects.json is out of date", file=sys.stderr)
            return 1
        print("projects.json matches GitHub")
        return 0

    OUT.write_text(new, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} - {fresh['count']} projects")
    for p in fresh["projects"]:
        flag = "*" if p["featured"] else " "
        shot = "img" if p["image"] else "   "
        print(f"  {flag} {p['name'][:30]:<30} {str(p['language'] or '-'):<10} "
              f"{shot}  {p['updated']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
