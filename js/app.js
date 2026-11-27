/**
 * Loads the work, lays out the world, and opens the panels.
 *
 * The project list comes from data/projects.json, which a GitHub Action
 * rewrites every night from the GitHub API. The page then tries the API
 * itself, quietly, and uses that instead if it answers - so a repository
 * pushed an hour ago is already here, and a rate-limited or offline visitor
 * still gets the committed copy. Same arrangement as the database in
 * monsoon-to-plate: a file that always works, with a live source in front.
 *
 * Nothing here is hand-maintained. Adding a project to the site means
 * pushing a repository.
 */
import { World } from "./world.js";

const USER = "soumyadip-admin";
const GAP = 520;                       // horizontal distance between places

/* The parts of the story that are not repositories. Dates put them in the
   right order among the projects rather than in a separate section. */
const MILESTONES = [
  {
    date: "2019-01-01",
    title: "Five years on the phones",
    era: "Before the data",
    body: "Customer service at Alorica and Teleperformance. Thousands of "
        + "conversations with people whose problem was real and whose patience "
        + "was finite. It is the best training in asking what someone actually "
        + "needs that I could have had, and it is why I would rather give a "
        + "stakeholder one honest number than five flattering ones.",
  },
  {
    date: "2025-11-01",
    title: "Google Data Analytics",
    era: "The turn",
    body: "Certified, and then immediately aware that a certificate proves you "
        + "can follow a course. So I started building things that had to work "
        + "when nobody was watching: scheduled, tested, deployed, and wrong in "
        + "public if I got them wrong.",
  },
];

const el = (id) => document.getElementById(id);
const fmt = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB",
  { month: "short", year: "numeric", timeZone: "UTC" });

/* ------------------------------------------------------------ the data */

async function committed() {
  const r = await fetch("data/projects.json", { cache: "no-cache" });
  if (!r.ok) throw new Error("no projects.json");
  return r.json();
}

/** Best effort only. Any failure at all and we keep the committed copy. */
async function live(fallback) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch(
      `https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`,
      { signal: ctrl.signal, headers: { Accept: "application/vnd.github+json" } });
    clearTimeout(timer);
    if (!r.ok) return fallback;

    const known = new Map(fallback.projects.map((p) => [p.name, p]));
    const fresh = (await r.json())
      .filter((x) => !x.fork && !x.archived
                  && !(x.topics || []).map((t) => t.toLowerCase()).includes("hide")
                  && x.name !== "data-analyst-portfolio" && x.name !== USER)
      .map((x) => {
        const was = known.get(x.name) || {};
        const topics = (x.topics || []).map((t) => t.toLowerCase());
        return {
          ...was,
          name: x.name,
          title: was.title || x.name.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          blurb: (x.description || "").trim() || was.blurb || "",
          language: x.language,
          topics: topics.filter((t) => t !== "hide" && t !== "featured"),
          repo: x.html_url,
          live: (x.homepage || "").trim() || null,
          stars: x.stargazers_count,
          created: x.created_at.slice(0, 10),
          updated: x.pushed_at.slice(0, 10),
          featured: topics.includes("featured"),
          image: was.image || null,      // only the build step checks for these
        };
      });
    return fresh.length ? { ...fallback, projects: fresh, source: "live" } : fallback;
  } catch {
    return fallback;
  }
}

/* ----------------------------------------------------------- the layout */

function layout(projects) {
  const items = [
    ...MILESTONES.map((m) => ({ ...m, kind: "milestone", when: m.date })),
    ...projects.map((p) => ({ ...p, kind: "project", when: p.created })),
  ].sort((a, b) => a.when.localeCompare(b.when));

  return items.map((it, i) => ({
    ...it,
    x: 620 + i * GAP,
    // Tall enough to live in the sky rather than hug the ground, and varied
    // so the horizon is not a row of identical posts.
    height: it.kind === "milestone" ? 170
      : it.featured ? 340 : 210 + ((i * 53) % 90),
    sub: it.kind === "milestone" ? fmt(it.when)
      : [it.language, it.live ? "live" : null].filter(Boolean).join(" · "),
  }));
}

/* ----------------------------------------------------------- the panels */

function escape(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function sheetFor(p) {
  if (p.kind === "milestone") {
    return `<p class="era">${escape(p.era)}</p>
            <h2 id="sheetTitle">${escape(p.title)}</h2>
            <p class="when">${escape(fmt(p.when))}</p>
            <p class="blurb">${escape(p.body)}</p>`;
  }
  const shot = p.image
    ? `<img class="sheet-shot" src="${escape(p.image)}" alt="A screenshot of ${escape(p.title)}" loading="lazy">`
    : "";
  const tags = [
    p.language ? `<span class="tag lang">${escape(p.language)}</span>` : "",
    p.live ? `<span class="tag live">live</span>` : "",
    ...(p.topics || []).slice(0, 4).map((t) => `<span class="tag">${escape(t)}</span>`),
  ].join("");
  const live = p.live
    ? `<a class="btn primary" href="${escape(p.live)}" target="_blank" rel="noopener">Open it →</a>` : "";
  return `${shot}
    <h2 id="sheetTitle">${escape(p.title)}</h2>
    <p class="when">Started ${escape(fmt(p.created))} · last worked on ${escape(fmt(p.updated))}</p>
    ${p.blurb ? `<p class="blurb">${escape(p.blurb)}</p>` : ""}
    <div class="tags">${tags}</div>
    <div class="actions">${live}
      <a class="btn" href="${escape(p.repo)}" target="_blank" rel="noopener">Read the code</a>
    </div>`;
}

/* -------------------------------------------------------------- startup */

function plainList(data) {
  el("fallbackNote").textContent =
    `${data.projects.length} projects, newest first. This is the same list the world shows.`;
  el("fallbackList").innerHTML = data.projects.map((p) => `
    <li><h2>${escape(p.title)}</h2>
      <p>${escape(p.blurb || "")}</p>
      <a href="${escape(p.repo)}">Code</a>
      ${p.live ? ` · <a href="${escape(p.live)}">Live</a>` : ""}</li>`).join("");
  el("fallback").hidden = false;
  el("loader").classList.add("gone");
}

async function main() {
  const canvas = el("world");
  let data;
  try {
    data = await committed();
  } catch {
    el("loaderLine").textContent = "Could not load the project list.";
    return;
  }

  // No canvas, no world. Give them the list instead of a blank screen.
  if (!canvas.getContext || !canvas.getContext("2d")) return plainList(data);

  const places = layout(data.projects);
  const world = new World(canvas, places, {
    onOpen: (p) => open(p),
    onMove: (journey) => { el("progressBar").style.width = (journey * 100).toFixed(1) + "%"; },
  });
  world.start();

  el("loaderLine").textContent =
    `${data.projects.length} projects · ${places.length} places to visit`;
  const enter = el("enter");
  enter.disabled = false;
  enter.addEventListener("click", () => {
    el("loader").classList.add("gone");
    document.body.classList.add("entered");
    setTimeout(() => el("hint").classList.add("faded"), 7000);
  });

  // --- the sheet
  const sheet = el("sheet"), scrim = el("scrim"), body = el("sheetBody");
  let openPlace = null;
  function open(p) {
    openPlace = p;
    body.innerHTML = sheetFor(p);
    sheet.hidden = false;
    scrim.hidden = false;
    el("sheetClose").focus();
    if (p.kind === "project") history.replaceState(null, "", "#" + p.name);
    world.goTo(p.x);
  }
  function close() {
    openPlace = null;
    sheet.hidden = true;
    scrim.hidden = true;
    history.replaceState(null, "", location.pathname + location.search);
  }
  el("sheetClose").addEventListener("click", close);
  scrim.addEventListener("click", close);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && openPlace) close(); });

  el("home").addEventListener("click", (e) => { e.preventDefault(); close(); world.goTo(0); });

  // --- deep link: #monsoon-to-plate lands on that place with the panel open
  const wanted = decodeURIComponent(location.hash.slice(1));
  if (wanted) {
    const p = places.find((q) => q.name === wanted);
    if (p) {
      world.goTo(p.x, true);
      el("loader").classList.add("gone");
      document.body.classList.add("entered");
      open(p);
    }
  }

  // --- then quietly ask GitHub whether anything has changed since the build
  const latest = await live(data);
  if (latest.source === "live" && latest.projects.length !== data.projects.length) {
    el("loaderLine").textContent =
      `${latest.projects.length} projects · refreshed from GitHub just now`;
  }
}

main();
