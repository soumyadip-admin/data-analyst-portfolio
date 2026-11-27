# Soumyadip Sarkar — portfolio

**<https://soumyadip-admin.github.io/data-analyst-portfolio/>**

A world you drag across. Each light on the horizon is a project; the earlier
ones sit to the left, because the layout is the timeline. Click a light and
the panel tells you what it is, what it is written in, and where to see it
running.

## It updates itself

Nothing on this site is hand-maintained. **Push a repository and it appears
here.** Opt-out, not opt-in — a portfolio that needs you to remember to add
things is a portfolio that goes stale.

| Topic on a repo | What it does |
|---|---|
| *(none)* | it appears, newest first |
| `hide` | it does not appear |
| `featured` | it appears first, and its light is taller |

Everything shown comes from the GitHub API: the description, the language,
the homepage link, the stars, the dates. Where a repository has no
description, the first real sentence of its README is used instead. Where it
has `docs/screenshot.jpg`, `web/og.png` or similar, that becomes the panel
image.

### Two sources, in front of each other

`.github/workflows/refresh.yml` runs nightly, rewrites `data/projects.json`
from the API, and commits it only if something actually changed. The page
then asks the API itself when a visitor arrives, quietly, and uses that if it
answers.

So a repository pushed an hour ago is already on the site — and a visitor who
is offline, rate-limited, or behind something strict still gets the committed
copy. The file is what always works; the live call is the shortcut in front
of it. The job refuses to commit a list with nothing in it, because a
portfolio showing zero projects is worse than one that is a day old.

## Layout

```
index.html              the page
css/app.css             all of the styling
js/world.js             the canvas world: terrain, rain, parallax, the drag
js/app.js               loads the projects, lays out the places, opens panels
data/projects.json      written by the job, read by the page
tools/build_projects.py reads GitHub, writes the file above
og.png                  the link-preview card
classic/                the previous version of this site, kept
```

## Running it

No build step, no dependencies, nothing to install:

```bash
python -m http.server 8080      # then open http://localhost:8080
python tools/build_projects.py  # refresh the project list by hand
```

`tools/build_projects.py --check` exits non-zero when the committed list has
drifted from GitHub, which is the thing to run before a hand commit.

## Notes on how it is drawn

The world is 2D canvas, not WebGL. What makes it feel like somewhere is the
parallax and the weight of the drag, and neither needs a GPU — which matters
when the person opening it is on a phone on a train.

The ridgelines come out of a seeded noise function, so they are organic but
identical on every visit. The sky moves through the journey: first light at
the start, the storm in the middle, clearing towards the present. Rain is
heaviest halfway along.

Three things it does not do: no canvas means the plain list of projects
instead of a blank screen; `prefers-reduced-motion` stops the rain and the
easing; and every project is reachable by keyboard and by deep link
(`#monsoon-to-plate` opens that panel directly).
