/**
 * Connects Soumyadip Sarkar's live GitHub project feed to the interactive 3D
 * Sunset Riverside World.
 *
 * Self-updating architecture:
 * - Reads data/projects.json (rewritten nightly by GitHub Actions).
 * - Quietly checks the live GitHub API on load so newly pushed repositories
 *   appear immediately without editing HTML.
 * - Opt-out by default: topic "hide" removes a repo; topic "featured" pins it
 *   first with a golden gallery pedestal.
 */
import { World3D } from "./world3d.js";
import { Soundscape } from "./audio.js";

const USER = "soumyadip-admin";
const EMAIL = "soumyadipsarkar2106@gmail.com";
const LINKEDIN = "https://www.linkedin.com/in/soumyadip-sarkar-1169aa131";

const MILESTONES = [
  {
    id: "phones",
    date: "2019-01-01",
    era: "2019 — 2024 · Origin",
    title: "Five years on the phones",
    body: "Customer service at Alorica and Teleperformance. Thousands of live "
        + "conversations with people whose problem was real and whose patience "
        + "was finite. It is the best training in asking what someone actually "
        + "needs — and it is why I would rather give a stakeholder one honest "
        + "number than five flattering ones.",
  },
  {
    id: "pivot",
    date: "2025-11-01",
    era: "Nov 2025 · The Turn",
    title: "Google Data Analytics & Building in Public",
    body: "Certified across Google Data Analytics, Google Cybersecurity, "
        + "Accenture Analytics, and Morgan Stanley Excel — then immediately "
        + "aware that a certificate only proves you can finish a course. So I "
        + "started building systems that run when nobody is watching: nightly "
        + "pipelines, statistical tests, and live web tools that show plainly "
        + "when a pattern is real — and when it isn't.",
  },
];

const SKILLS = [
  {
    id: "python-sql",
    tag: "Data Engineering & Analysis",
    title: "Python & SQL",
    tools: ["Python", "SQLite", "SQL", "Pandas", "NumPy", "ETL Pipelines"],
    summary: "End-to-end automated data ingestion, cleaning, relational schema "
      + "design, and reproducible analysis pipelines — from raw open-data APIs "
      + "to production SQLite databases published nightly.",
  },
  {
    id: "stats-r",
    tag: "Statistical Rigor",
    title: "R & Statistical Testing",
    tools: ["R", "tidyverse", "ggplot2", "Hypothesis Testing", "Bonferroni Correction", "Regression & ANOVA"],
    summary: "Testing whether an effect actually survives multiple-comparison "
      + "corrections before claiming a finding. In Monsoon to Plate, 21 "
      + "commodities were tested across lags 0–8 months; only onions survived "
      + "Bonferroni correction (61 of 63 markets, p = 4e-16).",
  },
  {
    id: "viz-bi",
    tag: "Decision Storytelling",
    title: "Tableau, Power BI & Excel",
    tools: ["Tableau", "Power BI", "Excel", "Power Query", "KPI Design", "Stakeholder Reporting"],
    summary: "Executive-ready dashboards and clean visual narratives shaped by "
      + "five years of real customer operations — clear enough for non-technical "
      + "decision-makers to act on immediately.",
  },
  {
    id: "automation",
    tag: "Self-Updating Systems",
    title: "Automation & Open Data",
    tools: ["GitHub Actions", "Flask", "REST APIs", "ERA5 / Open-Meteo", "WFP HDX", "Render & GitHub Pages"],
    summary: "Building live projects that rebuild and redeploy themselves every "
      + "night via GitHub Actions — including this 3D portfolio, which updates "
      + "its waterfront gallery automatically whenever a new repo is pushed.",
  },
];

const el = (id) => document.getElementById(id);
const fmt = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB",
  { month: "short", year: "numeric", timeZone: "UTC" });

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

/* ----------------------------------------------------------- data loading */

async function loadCommitted() {
  const r = await fetch("data/projects.json", { cache: "no-cache" });
  if (!r.ok) throw new Error("Could not load data/projects.json");
  return r.json();
}

async function fetchLiveRepos(fallback) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3200);
    const r = await fetch(
      `https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`,
      { signal: ctrl.signal, headers: { Accept: "application/vnd.github+json" } }
    );
    clearTimeout(timer);
    if (!r.ok) return fallback;

    const known = new Map((fallback.projects || []).map((p) => [p.name, p]));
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
          image: was.image || null,
        };
      });

    // Featured first, then Monsoon to Plate flagship, then newest updated
    fresh.sort((a, b) => {
      const fa = a.featured ? 2 : (a.name === "monsoon-to-plate" ? 1 : 0);
      const fb = b.featured ? 2 : (b.name === "monsoon-to-plate" ? 1 : 0);
      if (fa !== fb) return fb - fa;
      return (b.updated || "").localeCompare(a.updated || "");
    });

    return fresh.length ? { ...fallback, projects: fresh, source: "live" } : fallback;
  } catch {
    return fallback;
  }
}

/* ----------------------------------------------------------- sheet templates */

function sheetForProject(p) {
  const shot = p.image
    ? `<img class="sheet-shot" src="${escapeHtml(p.image)}" alt="Screenshot of ${escapeHtml(p.title)}" loading="lazy">`
    : "";
  const tags = [
    p.featured ? `<span class="tag featured">★ Featured</span>` : "",
    p.live ? `<span class="tag live">● Live</span>` : "",
    p.language ? `<span class="tag lang">${escapeHtml(p.language)}</span>` : "",
    ...(p.topics || []).slice(0, 5).map((t) => `<span class="tag">${escapeHtml(t)}</span>`),
  ].join("");
  const liveBtn = p.live
    ? `<a class="btn primary" href="${escapeHtml(p.live)}" target="_blank" rel="noopener">Open Live Project →</a>`
    : "";
  const extraProof = p.name === "monsoon-to-plate"
    ? `<div class="proof-callout">
         <strong>Key Statistical Finding:</strong> Tested 21 Indian commodities across 62 years of ERA5 rainfall and 216,151 WFP market prices (lags 0–8 months). Only <em>onions</em> survive a Bonferroni correction — significant in 61 of 63 markets (sign test <code>p = 4e-16</code>). Rebuilds and redeploys nightly via GitHub Actions.
       </div>`
    : "";

  return `
    ${shot}
    <p class="era">GitHub Project · ${p.live ? "Deployed Live" : "Open Source"}</p>
    <h2 id="sheetTitle">${escapeHtml(p.title)}</h2>
    <p class="when">Started ${escapeHtml(fmt(p.created))} · last updated ${escapeHtml(fmt(p.updated))}</p>
    ${p.blurb ? `<p class="blurb">${escapeHtml(p.blurb)}</p>` : ""}
    ${extraProof}
    <div class="tags">${tags}</div>
    <div class="actions">
      ${liveBtn}
      <a class="btn" href="${escapeHtml(p.repo)}" target="_blank" rel="noopener">Read the Code</a>
    </div>
  `;
}

function sheetForMilestone(m) {
  return `
    <p class="era">${escapeHtml(m.era)}</p>
    <h2 id="sheetTitle">${escapeHtml(m.title)}</h2>
    <p class="when">${escapeHtml(fmt(m.date))}</p>
    <p class="blurb">${escapeHtml(m.body)}</p>
  `;
}

function sheetForAbout() {
  return `
    <p class="era">About Me · Kolkata, India</p>
    <h2 id="sheetTitle">Soumyadip Sarkar — Data Analyst</h2>
    <p class="blurb">
      I build automated, reproducible data analysis pipelines and check whether a pattern is statistically real before claiming it.
    </p>
    <div class="proof-callout">
      <strong>Flagship Proof — Monsoon to Plate:</strong> Joined 62 years of ERA5 satellite rainfall to 216,151 Indian WFP market prices across lags 0–8 months. Of 21 commodities tested, only onions survive a Bonferroni correction — 61 of 63 markets, sign test <code>p = 4e-16</code>.
    </div>
    <h3 class="subhead">From Customer Operations to Data</h3>
    <p class="blurb">
      Before data analytics, I spent five years on the phones at Alorica and Teleperformance. Listening to thousands of real customers taught me to skip jargon and deliver clear, honest numbers stakeholders can act on.
    </p>
    <h3 class="subhead">Certifications</h3>
    <div class="tags">
      <span class="tag lang">Google Data Analytics</span>
      <span class="tag lang">Google Cybersecurity</span>
      <span class="tag">Accenture Analytics</span>
      <span class="tag">Morgan Stanley Excel</span>
    </div>
    <div class="actions">
      <a class="btn primary" href="https://monsoon-to-plate.onrender.com" target="_blank" rel="noopener">Explore Monsoon to Plate →</a>
      <a class="btn" href="${LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a>
    </div>
  `;
}

function sheetForSkill(s) {
  const pills = (s.tools || []).map((t) => `<span class="tag lang">${escapeHtml(t)}</span>`).join("");
  return `
    <p class="era">${escapeHtml(s.tag || "Toolkit & Craft")}</p>
    <h2 id="sheetTitle">${escapeHtml(s.title)}</h2>
    <p class="blurb">${escapeHtml(s.summary)}</p>
    <div class="tags">${pills}</div>
  `;
}

function sheetForAllSkills() {
  return `
    <p class="era">Toolkit & Craft</p>
    <h2 id="sheetTitle">How I Turn Raw Data Into Honest Answers</h2>
    <div class="skill-grid">
      ${SKILLS.map((s) => `
        <div class="skill-card">
          <h3>${escapeHtml(s.title)}</h3>
          <p>${escapeHtml(s.summary)}</p>
          <div class="tags">${s.tools.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join("")}</div>
        </div>
      `).join("")}
    </div>
  `;
}

function sheetForContact() {
  return `
    <p class="era">Sunset Lighthouse Pier · Open to Roles</p>
    <h2 id="sheetTitle">Let's Work Together</h2>
    <p class="blurb">
      Looking for a Data Analyst in India (remote or Kolkata) who builds self-updating pipelines, tests findings rigorously, and communicates plainly? I'd love to connect.
    </p>
    <div class="actions">
      <a class="btn primary" href="mailto:${EMAIL}">Email Me →</a>
      <a class="btn" href="${LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a>
      <a class="btn" href="https://github.com/${USER}" target="_blank" rel="noopener">GitHub</a>
    </div>
    <p class="when" style="margin-top:18px;">Direct email: ${EMAIL}</p>
  `;
}

/* ----------------------------------------------------------- zone HUD cards */

function zoneCardContent(zoneId, projects) {
  const flagship = projects.find((p) => p.name === "monsoon-to-plate") || projects[0];
  switch (zoneId) {
    case "welcome":
      return {
        step: "01 / 06 · Arrival Overlook",
        title: "Welcome to My World",
        text: "A live, interactive 3D journey through my data analytics work. Scroll, drag, or click any landmark ahead to explore.",
        primary: { label: "Start Exploring →", action: "next" },
        secondary: { label: "▶ Auto-Tour", action: "tour" },
      };
    case "about":
      return {
        step: "02 / 06 · Riverside Promenade",
        title: "About Me",
        text: "Data Analyst in Kolkata, India. Five years on the phones at Alorica & Teleperformance taught me clarity — now I build self-updating pipelines and test whether patterns are actually real.",
        primary: { label: "Read My Full Story", action: "open-about" },
        secondary: { label: "Cross the Bridge →", action: "next" },
      };
    case "skills":
      return {
        step: "03 / 06 · Grand Arch Bridge",
        title: "Toolkit & Craft",
        text: "Python, SQL, R, statistical testing (Bonferroni correction, regression), Tableau, Power BI, Excel, and nightly GitHub Actions pipelines. Click any glowing bridge totem to inspect.",
        primary: { label: "View Full Toolkit", action: "open-skills" },
        secondary: { label: "See Flagship Work →", action: "next" },
      };
    case "flagship":
      return {
        step: "04 / 06 · Monsoon Observatory",
        title: "Monsoon to Plate",
        text: "62 years of ERA5 rainfall joined to 216,151 Indian WFP food prices. Of 21 commodities tested, only onions survive Bonferroni correction — 61 of 63 markets (p = 4e-16).",
        primary: flagship?.live
          ? { label: "Open Live App ↗", href: flagship.live }
          : { label: "Inspect Flagship", action: "open-flagship" },
        secondary: { label: "Inspect Details", action: "open-flagship" },
      };
    case "projects":
      return {
        step: `05 / 06 · Waterfront Gallery (${projects.length} Live Repos)`,
        title: "Auto-Updated Project Boulevard",
        text: "Every public GitHub repository appears automatically as a 3D gallery stand along this promenade. Click any billboard — or pick a project below.",
        projectChips: projects.slice(0, 6),
        primary: { label: "Sunset Pier →", action: "next" },
      };
    case "contact":
      return {
        step: "06 / 06 · Sunset Lighthouse Pier",
        title: "Let's Connect",
        text: "Thanks for traveling through my world! Reach out for Data Analyst roles, collaborations, or a chat about open Indian datasets.",
        primary: { label: "Get in Touch →", action: "open-contact" },
        secondary: { label: "↺ Replay Journey", action: "restart" },
      };
    default:
      return null;
  }
}

/* ----------------------------------------------------------- fallback list */

function showPlainFallback(data) {
  el("fallbackNote").textContent =
    `${data.projects.length} live GitHub projects. Your browser does not support WebGL 3D, so here is the fast accessible view.`;
  el("fallbackList").innerHTML = data.projects.map((p) => `
    <li>
      <h2>${escapeHtml(p.title)}</h2>
      <p>${escapeHtml(p.blurb || "")}</p>
      <a href="${escapeHtml(p.repo)}" target="_blank" rel="noopener">Code</a>
      ${p.live ? ` · <a href="${escapeHtml(p.live)}" target="_blank" rel="noopener">Live App</a>` : ""}
    </li>
  `).join("");
  el("fallback").hidden = false;
  el("loader").classList.add("gone");
}

/* ----------------------------------------------------------- bootstrap */

async function main() {
  let data;
  try {
    data = await loadCommitted();
  } catch {
    el("loaderLine").textContent = "Could not load data/projects.json.";
    return;
  }

  if (!hasWebGL()) {
    showPlainFallback(data);
    return;
  }

  // Try live GitHub API quickly (3.2s cap) before building kiosks so brand-new repos show immediately!
  el("loaderLine").textContent = "Checking GitHub for your latest projects…";
  data = await fetchLiveRepos(data);

  // Order flagship Monsoon to Plate prominently in the gallery
  const projects = [...(data.projects || [])].sort((a, b) => {
    const fa = a.featured ? 2 : (a.name === "monsoon-to-plate" ? 1 : 0);
    const fb = b.featured ? 2 : (b.name === "monsoon-to-plate" ? 1 : 0);
    if (fa !== fb) return fb - fa;
    return (b.updated || "").localeCompare(a.updated || "");
  });

  const sound = new Soundscape();
  const sheet = el("sheet");
  const scrim = el("scrim");
  const sheetBody = el("sheetBody");
  const zoneCard = el("zoneCard");
  const progressBar = el("progressBar");
  const tourBtn = el("tourBtn");
  const freeBtn = el("freeBtn");
  const soundBtn = el("soundBtn");
  const freeBanner = el("freeBanner");

  let world;
  let openItem = null;

  function openSheet(html, hashName = null) {
    openItem = true;
    sheetBody.innerHTML = html;
    sheet.hidden = false;
    scrim.hidden = false;
    document.body.classList.add("modal-open");
    el("sheetClose").focus();
    sound.chime(659.25);
    if (hashName) {
      history.replaceState(null, "", "#" + encodeURIComponent(hashName));
    }
  }

  function closeSheet() {
    openItem = null;
    sheet.hidden = true;
    scrim.hidden = true;
    document.body.classList.remove("modal-open");
    if (location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function renderZoneCard(zone) {
    const info = zoneCardContent(zone.id, projects);
    if (!info) return;

    // Update top nav active state
    document.querySelectorAll(".zone-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.zone === zone.id);
    });

    const chipsHtml = info.projectChips
      ? `<div class="mini-chips">${info.projectChips.map((p) =>
          `<button type="button" class="mini-chip" data-project="${escapeHtml(p.name)}">${escapeHtml(p.title)}</button>`
        ).join("")}</div>`
      : "";

    const primaryHtml = info.primary
      ? (info.primary.href
        ? `<a class="zc-btn primary" href="${escapeHtml(info.primary.href)}" target="_blank" rel="noopener">${escapeHtml(info.primary.label)}</a>`
        : `<button type="button" class="zc-btn primary" data-action="${info.primary.action}">${escapeHtml(info.primary.label)}</button>`)
      : "";

    const secondaryHtml = info.secondary
      ? `<button type="button" class="zc-btn" data-action="${info.secondary.action}">${escapeHtml(info.secondary.label)}</button>`
      : "";

    zoneCard.innerHTML = `
      <p class="zc-step">${escapeHtml(info.step)}</p>
      <h2 class="zc-title">${escapeHtml(info.title)}</h2>
      <p class="zc-text">${escapeHtml(info.text)}</p>
      ${chipsHtml}
      <div class="zc-actions">${primaryHtml}${secondaryHtml}</div>
    `;
  }

  // Instantiate the 3D Sunset Riverside World
  try {
    world = new World3D(el("world"), { projects, milestones: MILESTONES, skills: SKILLS }, {
      onProgress: (p) => {
        progressBar.style.width = (p * 100).toFixed(1) + "%";
      },
      onZoneChange: (zone) => {
        renderZoneCard(zone);
      },
      onAutoTourChange: (active) => {
        tourBtn.classList.toggle("active", active);
        tourBtn.textContent = active ? "⏸ Pause Tour" : "▶ Auto-Tour";
      },
      onFreeModeChange: (active) => {
        freeBtn.classList.toggle("active", active);
        freeBtn.textContent = active ? "🛤 Back to Path" : "🧭 Free Explore";
        freeBanner.hidden = !active;
        zoneCard.classList.toggle("dimmed", active);
      },
      onInspect: (meta) => {
        if (meta.kind === "project") {
          openSheet(sheetForProject(meta.data), meta.data.name);
        } else if (meta.kind === "milestone") {
          openSheet(sheetForMilestone(meta.data));
        } else if (meta.kind === "about") {
          openSheet(sheetForAbout());
        } else if (meta.kind === "skill") {
          openSheet(sheetForSkill(meta.data));
        } else if (meta.kind === "contact") {
          openSheet(sheetForContact());
        }
      },
    });
    world.start();
  } catch (err) {
    console.error("WebGL init error:", err);
    showPlainFallback(data);
    return;
  }

  // Populate initial zone card
  renderZoneCard({ id: "welcome" });

  // Arrival button
  const srcNote = data.source === "live" ? "synced live from GitHub" : "loaded";
  el("loaderLine").textContent = `${projects.length} projects ${srcNote} · Sunset Riverside World ready`;
  const enterBtn = el("enter");
  enterBtn.disabled = false;
  enterBtn.addEventListener("click", () => {
    el("loader").classList.add("gone");
    document.body.classList.add("entered");
    setTimeout(() => el("hint").classList.add("faded"), 9000);
  });

  // Top nav zone pills
  document.querySelectorAll(".zone-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeSheet();
      world.goToZone(btn.dataset.zone);
      sound.chime(523.25);
    });
  });

  el("home").addEventListener("click", (e) => {
    e.preventDefault();
    closeSheet();
    world.goToZone("welcome");
  });

  // Bottom controls: Prev / Next / Auto-Tour / Free Explore / Sound
  el("prevZone").addEventListener("click", () => world.stepZone(-1));
  el("nextZone").addEventListener("click", () => world.stepZone(1));
  tourBtn.addEventListener("click", () => world.toggleAutoTour());
  freeBtn.addEventListener("click", () => world.toggleFreeMode());
  soundBtn.addEventListener("click", () => {
    const on = sound.toggle();
    soundBtn.classList.toggle("active", on);
    soundBtn.textContent = on ? "🔊 Sound On" : "🔇 Sound";
  });

  // Zone card button delegation
  zoneCard.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-project]");
    if (chip) {
      const name = chip.dataset.project;
      const proj = projects.find((p) => p.name === name);
      if (proj) {
        world.goToProject(name);
        openSheet(sheetForProject(proj), name);
      }
      return;
    }

    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === "next") world.stepZone(1);
    else if (act === "tour") world.toggleAutoTour();
    else if (act === "restart") world.goToZone("welcome");
    else if (act === "open-about") openSheet(sheetForAbout());
    else if (act === "open-skills") openSheet(sheetForAllSkills());
    else if (act === "open-contact") openSheet(sheetForContact());
    else if (act === "open-flagship") {
      const flag = projects.find((p) => p.name === "monsoon-to-plate") || projects[0];
      if (flag) openSheet(sheetForProject(flag), flag.name);
    }
  });

  // Modal close handlers
  el("sheetClose").addEventListener("click", closeSheet);
  scrim.addEventListener("click", closeSheet);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && openItem) closeSheet();
  });

  // Deep link support: e.g. #monsoon-to-plate flies straight into the 3D world & opens panel
  function openFromHash(instant = false) {
    const wanted = decodeURIComponent(location.hash.slice(1));
    if (!wanted) return;
    const proj = projects.find((p) => p.name === wanted);
    if (proj) {
      el("loader").classList.add("gone");
      document.body.classList.add("entered");
      if (proj.name === "monsoon-to-plate") {
        world.goToZone("flagship", instant);
      } else {
        world.goToProject(proj.name, instant);
      }
      openSheet(sheetForProject(proj), proj.name);
    }
  }
  openFromHash(true);
  window.addEventListener("hashchange", () => openFromHash(false));
}

main();
