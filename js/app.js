/**
 * Soumyadip Sarkar — Interactive 3D Anime World Portfolio Controller
 *
 * Connects verified resume details (schooling, career history, full skills
 * matrix, and rich project case studies) with auto-updated GitHub repositories
 * (data/projects.json + live GitHub API refresh) and the AnimeAudio soundtrack.
 */
import { World3D } from "./world3d.js";
import { AnimeAudio } from "./audio.js";
import {
  PROFILE,
  EDUCATION,
  CERTIFICATIONS,
  EXPERIENCE,
  SKILL_CATEGORIES,
  PROJECT_DETAILS,
} from "./resumeData.js";

const USER = "soumyadip-admin";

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

/* ----------------------------------------------------------- GitHub data */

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

/**
 * For brand-new future repos not yet in PROJECT_DETAILS, fetch their GitHub README
 * live when clicked so they also display rich context instead of a 1-line stub!
 */
async function fetchReadmeSummary(repoName) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    const r = await fetch(`https://api.github.com/repos/${USER}/${repoName}/readme`, {
      signal: ctrl.signal,
      headers: { Accept: "application/vnd.github.raw+json" },
    });
    clearTimeout(t);
    if (!r.ok) return null;
    const md = await r.text();
    const lines = md.splitlines ? md.splitlines() : md.split(/\r?\n/);
    const bullets = [];
    const paras = [];
    for (const raw of lines) {
      const ln = raw.trim();
      if (!ln || ln.startsWith("#") || ln.startsWith("!") || ln.startsWith("[!") || ln.startsWith("```") || ln.startsWith("|")) continue;
      const clean = ln.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").trim();
      if (clean.startsWith("- ") || clean.startsWith("• ")) {
        if (clean.length > 22 && bullets.length < 4) bullets.push(clean.slice(2));
      } else if (clean.length > 40 && paras.length < 2) {
        paras.push(clean);
      }
    }
    return { overview: paras.join(" "), highlights: bullets };
  } catch {
    return null;
  }
}

/* ----------------------------------------------------------- rich modal sheets */

function sheetForProject(p, extraLive = null) {
  const detail = PROJECT_DETAILS[p.name] || extraLive || {};
  const shot = p.image
    ? `<img class="sheet-shot" src="${escapeHtml(p.image)}" alt="Screenshot of ${escapeHtml(p.title)}" loading="lazy">`
    : "";

  const metricsHtml = detail.metrics?.length
    ? `<div class="metric-grid">${detail.metrics.map((m) => `
        <div class="metric-tile">
          <span class="metric-val">${escapeHtml(m.value)}</span>
          <span class="metric-lbl">${escapeHtml(m.label)}</span>
        </div>`).join("")}</div>`
    : "";

  const overview = detail.overview || p.blurb || "Open-source data analytics repository on GitHub.";
  const highlightsHtml = detail.highlights?.length
    ? `<h3 class="subhead">Key Findings & Highlights</h3>
       <ul class="detail-list">${detail.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`
    : "";

  const stackList = detail.stack?.length
    ? detail.stack
    : [p.language, ...(p.topics || [])].filter(Boolean);

  const tagsHtml = [
    p.name === "monsoon-to-plate" || p.featured ? `<span class="tag featured">★ Flagship</span>` : "",
    p.live ? `<span class="tag live">● Live Deployed</span>` : "",
    ...stackList.map((t) => `<span class="tag lang">${escapeHtml(t)}</span>`),
  ].join("");

  const liveBtn = p.live
    ? `<a class="btn primary" href="${escapeHtml(p.live)}" target="_blank" rel="noopener">Open Live Project ↗</a>`
    : "";

  return `
    ${shot}
    <p class="era">${escapeHtml(detail.subtitle || "GitHub Data Analytics Project")}</p>
    <h2 id="sheetTitle">${escapeHtml(p.title)}</h2>
    <p class="when">Started ${escapeHtml(fmt(p.created))} · Last updated ${escapeHtml(fmt(p.updated))}</p>
    ${metricsHtml}
    <h3 class="subhead">Overview</h3>
    <p class="blurb">${escapeHtml(overview)}</p>
    ${highlightsHtml}
    <h3 class="subhead">Skills & Tools Used</h3>
    <div class="tags">${tagsHtml}</div>
    <div class="actions">
      ${liveBtn}
      <a class="btn ${p.live ? "" : "primary"}" href="${escapeHtml(p.repo)}" target="_blank" rel="noopener">View Code & README on GitHub →</a>
    </div>
  `;
}

function sheetForAbout(focusTab = "about") {
  const eduHtml = EDUCATION.map((e) => `
    <div class="timeline-card">
      <div class="tl-head">
        <strong>${escapeHtml(e.degree)}</strong>
        <span class="tl-date">${escapeHtml(e.dates)}</span>
      </div>
      <p class="tl-org">${escapeHtml(e.school)}</p>
      <p class="tl-desc">${escapeHtml(e.details)}</p>
    </div>
  `).join("");

  const expHtml = EXPERIENCE.map((x) => `
    <div class="timeline-card">
      <div class="tl-head">
        <strong>${escapeHtml(x.role)}</strong>
        <span class="tl-date">${escapeHtml(x.dates)}</span>
      </div>
      <p class="tl-org">${escapeHtml(x.company)}</p>
      <ul class="detail-list compact">
        ${x.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
      </ul>
    </div>
  `).join("");

  const certHtml = CERTIFICATIONS.map((c) => `
    <div class="cert-card">
      <div class="tl-head">
        <strong>${escapeHtml(c.title)}</strong>
        <span class="tl-date">${escapeHtml(c.dates)}</span>
      </div>
      <p class="tl-org">${escapeHtml(c.issuer)}</p>
      <p class="tl-desc">${escapeHtml(c.focus)}</p>
    </div>
  `).join("");

  return `
    <p class="era">About Me · ${escapeHtml(PROFILE.location)}</p>
    <h2 id="sheetTitle">${escapeHtml(PROFILE.name)} — ${escapeHtml(PROFILE.role)}</h2>
    <p class="when">Languages: ${escapeHtml(PROFILE.languages.join(" · "))}</p>
    <p class="blurb">${escapeHtml(PROFILE.summary)}</p>

    <div class="proof-callout">
      <strong>Flagship Finding — Monsoon to Plate:</strong> ${escapeHtml(PROFILE.flagshipHighlight)}
    </div>

    <h3 class="subhead">Schooling & Education</h3>
    ${eduHtml}

    <h3 class="subhead" id="expSection">${focusTab === "experience" ? "★ " : ""}Work Experience</h3>
    ${expHtml}

    <h3 class="subhead">Certifications & Training</h3>
    <div class="cert-grid">${certHtml}</div>

    <div class="actions" style="margin-top:22px;">
      <a class="btn primary" href="${escapeHtml(PROFILE.flagshipUrl)}" target="_blank" rel="noopener">Open Monsoon to Plate ↗</a>
      <a class="btn" href="${escapeHtml(PROFILE.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>
      <a class="btn" href="${escapeHtml(PROFILE.github)}" target="_blank" rel="noopener">GitHub</a>
    </div>
  `;
}

function sheetForSkill(skill) {
  return `
    <p class="era">${escapeHtml(skill.tag)}</p>
    <h2 id="sheetTitle">${escapeHtml(skill.title)}</h2>
    <p class="blurb">${escapeHtml(skill.summary)}</p>
    <h3 class="subhead">Specific Skills & Technologies</h3>
    <div class="tags">${skill.skills.map((t) => `<span class="tag lang">${escapeHtml(t)}</span>`).join("")}</div>
    <div class="actions">
      <button type="button" class="btn primary" id="openFullSkillsBtn">View All 4 Skill Pillars →</button>
    </div>
  `;
}

function sheetForAllSkills() {
  return `
    <p class="era">Complete Skills & Capabilities Matrix</p>
    <h2 id="sheetTitle">Tools, Statistics & Automated Pipelines</h2>
    <p class="blurb">
      Every skill below is backed by verified work experience, certifications, or live public code in my GitHub repositories.
    </p>
    <div class="skill-grid">
      ${SKILL_CATEGORIES.map((s) => `
        <div class="skill-card">
          <p class="era" style="margin-bottom:4px;">${escapeHtml(s.tag)}</p>
          <h3>${escapeHtml(s.title)}</h3>
          <p>${escapeHtml(s.summary)}</p>
          <div class="tags">${s.skills.map((t) => `<span class="tag lang">${escapeHtml(t)}</span>`).join("")}</div>
        </div>
      `).join("")}
    </div>
  `;
}

function sheetForContact() {
  return `
    <p class="era">Sunset Lighthouse Pier · Open to Data Analyst Roles</p>
    <h2 id="sheetTitle">Let's Connect</h2>
    <p class="blurb">
      I'm looking for Data Analyst, BI Analyst, Reporting/MIS, or Operations Analytics roles across India (Bangalore, Kolkata, or Remote). Let's talk about data, dashboards, or open datasets.
    </p>
    <div class="metric-grid">
      <div class="metric-tile">
        <span class="metric-val">Bangalore / Kolkata</span>
        <span class="metric-lbl">Location & Remote</span>
      </div>
      <div class="metric-tile">
        <span class="metric-val">3 Languages</span>
        <span class="metric-lbl">English · Bengali · Hindi</span>
      </div>
    </div>
    <div class="actions" style="margin-top:18px;">
      <a class="btn primary" href="mailto:${escapeHtml(PROFILE.email)}">Email Soumyadip →</a>
      <a class="btn" href="${escapeHtml(PROFILE.linkedin)}" target="_blank" rel="noopener">LinkedIn Profile</a>
      <a class="btn" href="${escapeHtml(PROFILE.github)}" target="_blank" rel="noopener">GitHub Repos</a>
    </div>
    <p class="when" style="margin-top:16px;">Direct email: ${escapeHtml(PROFILE.email)}</p>
  `;
}

/* ----------------------------------------------------------- Zone Story Cards */

function zoneCardContent(zoneId, projects) {
  const flagship = projects.find((p) => p.name === "monsoon-to-plate") || projects[0];
  switch (zoneId) {
    case "welcome":
      return {
        step: "Chapter 01 / 06 · Departure Overlook",
        title: "Welcome to My Anime World",
        text: "Follow my traveler across this sunset valley to explore my schooling, work journey, complete analytics skills, and 10 live GitHub projects.",
        primary: { label: "Start the Journey →", action: "next" },
        secondary: { label: "▶ Auto-Tour", action: "tour" },
      };
    case "about":
      return {
        step: "Chapter 02 / 06 · Sakura Story Courtyard",
        title: "About Me, Schooling & Journey",
        text: "BHSM graduate from Guru Nanak Institute of Hotel Management, Kolkata (2016–2019). Operations & CRM data experience at Startek, Alorica (+15% data quality), Teleperformance, and Google Data Analytics certified.",
        primary: { label: "Read Full Resume & Story", action: "open-about" },
        secondary: { label: "Cross Skill Bridge →", action: "next" },
      };
    case "skills":
      return {
        step: "Chapter 03 / 06 · Lantern Arch Bridge",
        title: "Full Skills & Toolkit",
        text: "Advanced Excel (Macros, Power Query), Power BI, Tableau, SQL/SQLite (Joins, Window Functions), Python, R, statistical testing, and nightly GitHub Actions pipelines. Click any crystal!",
        primary: { label: "Inspect All Skills", action: "open-skills" },
        secondary: { label: "Visit Monsoon Shrine →", action: "next" },
      };
    case "flagship":
      return {
        step: "Chapter 04 / 06 · Monsoon Sky Observatory",
        title: "Flagship: Monsoon to Plate",
        text: "62 years of ERA5 rainfall joined to 216,151 Indian WFP prices. Of 21 commodities tested, only onions survive Bonferroni correction — 61 of 63 markets (p = 4e-16).",
        primary: flagship?.live
          ? { label: "Open Live App ↗", href: flagship.live }
          : { label: "Read Case Study", action: "open-flagship" },
        secondary: { label: "Full Case Study", action: "open-flagship" },
      };
    case "projects":
      return {
        step: `Chapter 05 / 06 · Project Boulevard (${projects.length} Live Repos)`,
        title: "Interactive Project Shrines",
        text: "Click any glowing billboard — or pick a project below — to read full findings, key metrics, tech stack, and code. New GitHub repos appear here automatically.",
        projectChips: projects.slice(0, 8),
        primary: { label: "Sunset Pier →", action: "next" },
      };
    case "contact":
      return {
        step: "Chapter 06 / 06 · Sunset Lighthouse Pier",
        title: "Let's Work Together",
        text: "Thank you for traveling through my world! Open to Data Analyst, BI, MIS & Operations Analytics roles across Bangalore, Kolkata, or Remote.",
        primary: { label: "Contact & Links →", action: "open-contact" },
        secondary: { label: "Full Resume", action: "open-about" },
      };
    default:
      return null;
  }
}

/* ----------------------------------------------------------- fallback */

function showPlainFallback(data) {
  el("fallbackNote").textContent =
    `${data.projects.length} live GitHub projects. WebGL 3D is unavailable on this browser, so here is the complete accessible view.`;
  el("fallbackList").innerHTML = data.projects.map((p) => {
    const d = PROJECT_DETAILS[p.name];
    return `
      <li>
        <h2>${escapeHtml(p.title)}</h2>
        <p>${escapeHtml(d?.overview || p.blurb || "")}</p>
        <a href="${escapeHtml(p.repo)}" target="_blank" rel="noopener">GitHub Code</a>
        ${p.live ? ` · <a href="${escapeHtml(p.live)}" target="_blank" rel="noopener">Live App</a>` : ""}
      </li>`;
  }).join("");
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

  el("loaderLine").textContent = "Syncing your live GitHub projects & painting the anime world…";
  data = await fetchLiveRepos(data);

  const projects = [...(data.projects || [])].sort((a, b) => {
    const fa = a.featured ? 2 : (a.name === "monsoon-to-plate" ? 1 : 0);
    const fb = b.featured ? 2 : (b.name === "monsoon-to-plate" ? 1 : 0);
    if (fa !== fb) return fb - fa;
    return (b.updated || "").localeCompare(a.updated || "");
  });

  const audio = new AnimeAudio();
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
  let cardCollapsed = false;

  function updateSoundButton(on) {
    soundBtn.classList.toggle("active", on);
    soundBtn.textContent = on ? "🔊 Music On" : "🔇 Music Off";
  }

  function openSheet(html, hashName = null) {
    openItem = true;
    sheetBody.innerHTML = html;
    sheet.hidden = false;
    scrim.hidden = false;
    sheet.scrollTop = 0;
    document.body.classList.add("modal-open");
    el("sheetClose").focus();
    audio.playOpen();
    if (hashName) history.replaceState(null, "", "#" + encodeURIComponent(hashName));

    // Bind dynamic button inside skill modal if present
    const fullSkillsBtn = el("openFullSkillsBtn");
    if (fullSkillsBtn) {
      fullSkillsBtn.addEventListener("click", () => openSheet(sheetForAllSkills()));
    }
  }

  async function openProjectSheet(proj) {
    openSheet(sheetForProject(proj), proj.name);
    if (!PROJECT_DETAILS[proj.name]) {
      const liveReadme = await fetchReadmeSummary(proj.name);
      if (liveReadme && openItem) {
        sheetBody.innerHTML = sheetForProject(proj, liveReadme);
      }
    }
  }

  function closeSheet() {
    openItem = null;
    sheet.hidden = true;
    scrim.hidden = true;
    document.body.classList.remove("modal-open");
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }

  function renderZoneCard(zone) {
    const info = zoneCardContent(zone.id, projects);
    if (!info) return;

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
      <div class="zc-head">
        <p class="zc-step">${escapeHtml(info.step)}</p>
        <button type="button" class="zc-min" data-action="toggle-card" aria-label="${cardCollapsed ? "Expand" : "Hide"} story card">${cardCollapsed ? "Expand" : "Hide"}</button>
      </div>
      <div class="zc-body" ${cardCollapsed ? "hidden" : ""}>
        <h2 class="zc-title">${escapeHtml(info.title)}</h2>
        <p class="zc-text">${escapeHtml(info.text)}</p>
        ${chipsHtml}
        <div class="zc-actions">${primaryHtml}${secondaryHtml}</div>
      </div>
    `;
  }

  try {
    world = new World3D(el("world"), { projects, skills: SKILL_CATEGORIES }, {
      onProgress: (p) => { progressBar.style.width = (p * 100).toFixed(1) + "%"; },
      onZoneChange: (zone) => {
        renderZoneCard(zone);
        audio.playStep();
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
        if (meta.kind === "project") openProjectSheet(meta.data);
        else if (meta.kind === "about") openSheet(sheetForAbout("about"));
        else if (meta.kind === "experience") openSheet(sheetForAbout("experience"));
        else if (meta.kind === "skill") openSheet(sheetForSkill(meta.data));
        else if (meta.kind === "contact") openSheet(sheetForContact());
      },
    });
    world.start();
  } catch (err) {
    console.error("WebGL init error:", err);
    showPlainFallback(data);
    return;
  }

  renderZoneCard({ id: "welcome" });

  const srcNote = data.source === "live" ? "synced live from GitHub" : "loaded";
  el("loaderLine").textContent = `${projects.length} full project case studies ${srcNote} · Anime soundtrack ready`;
  const enterBtn = el("enter");
  enterBtn.disabled = false;
  enterBtn.addEventListener("click", () => {
    el("loader").classList.add("gone");
    document.body.classList.add("entered");
    // Launch gentle Studio Ghibli-inspired piano soundtrack on user gesture!
    const started = audio.start();
    updateSoundButton(started);
    audio.playOpen();
    setTimeout(() => el("hint").classList.add("faded"), 9500);
  });

  document.querySelectorAll(".zone-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeSheet();
      world.goToZone(btn.dataset.zone);
      audio.playChime();
    });
  });

  el("home").addEventListener("click", (e) => {
    e.preventDefault();
    closeSheet();
    world.goToZone("welcome");
  });

  el("prevZone").addEventListener("click", () => world.stepZone(-1));
  el("nextZone").addEventListener("click", () => world.stepZone(1));
  tourBtn.addEventListener("click", () => world.toggleAutoTour());
  freeBtn.addEventListener("click", () => world.toggleFreeMode());
  soundBtn.addEventListener("click", () => updateSoundButton(audio.toggle()));

  zoneCard.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-project]");
    if (chip) {
      const name = chip.dataset.project;
      const proj = projects.find((p) => p.name === name);
      if (proj) {
        world.goToProject(name);
        openProjectSheet(proj);
      }
      return;
    }

    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === "toggle-card") {
      cardCollapsed = !cardCollapsed;
      renderZoneCard({ id: world.activeZoneId });
    } else if (act === "next") world.stepZone(1);
    else if (act === "tour") world.toggleAutoTour();
    else if (act === "restart") world.goToZone("welcome");
    else if (act === "open-about") openSheet(sheetForAbout("about"));
    else if (act === "open-skills") openSheet(sheetForAllSkills());
    else if (act === "open-contact") openSheet(sheetForContact());
    else if (act === "open-flagship") {
      const flag = projects.find((p) => p.name === "monsoon-to-plate") || projects[0];
      if (flag) openProjectSheet(flag);
    }
  });

  el("sheetClose").addEventListener("click", closeSheet);
  scrim.addEventListener("click", closeSheet);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && openItem) closeSheet();
  });

  function openFromHash(instant = false) {
    const wanted = decodeURIComponent(location.hash.slice(1));
    if (!wanted) return;
    const proj = projects.find((p) => p.name === wanted);
    if (proj) {
      el("loader").classList.add("gone");
      document.body.classList.add("entered");
      if (proj.name === "monsoon-to-plate") world.goToZone("flagship", instant);
      else world.goToProject(proj.name, instant);
      openProjectSheet(proj);
    }
  }
  openFromHash(true);
  window.addEventListener("hashchange", () => openFromHash(false));
}

main();
