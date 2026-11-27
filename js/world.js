/**
 * The world: a landscape you drag across, drawn on one canvas.
 *
 * Not a 3D model. Everything here is generated - the ridgelines come out of a
 * seeded noise function, the rain out of a particle list, and the positions of
 * the places out of the project dates. So the shape of the world is the shape
 * of the work, and adding a repository changes the map rather than needing a
 * new asset.
 *
 * Layers, back to front, each moving at its own rate so the distance reads:
 *
 *     sky        0      a gradient that changes as you travel
 *     stars      0.04
 *     far ridge  0.16
 *     mid ridge  0.38
 *     rain       0.80   density rises in the middle of the journey
 *     ground     1.00   the path, and the places standing on it
 *
 * Deliberately 2D canvas rather than WebGL. A portfolio has to open on
 * whatever a recruiter is holding, and the thing that makes this feel good is
 * the parallax and the weight of the drag, neither of which needs a GPU.
 */

const SEED = 20261127;

/** Mulberry32: small, fast, and the same every time, which terrain needs. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Value noise in one dimension, smoothed. Enough for a horizon. */
function makeNoise(seed) {
  const r = rng(seed);
  const table = Array.from({ length: 512 }, () => r());
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);                 // smoothstep
    const a = table[((i % 512) + 512) % 512];
    const b = table[(((i + 1) % 512) + 512) % 512];
    return a + (b - a) * u;
  };
}

function fbm(noise, x, octaves = 4) {
  let v = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    v += noise(x * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.07;
  }
  return v / norm;
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* The sky through the journey. Dawn at the start, the monsoon in the middle
   where the real work is, clearing towards the present. */
const SKIES = [
  { at: 0.00, top: [18, 24, 44], bot: [86, 62, 58] },   // first light
  { at: 0.30, top: [12, 20, 36], bot: [40, 54, 76] },   // overcast
  { at: 0.58, top: [8, 12, 20], bot: [22, 32, 48] },    // the storm
  { at: 0.82, top: [14, 26, 46], bot: [58, 86, 116] },  // breaking
  { at: 1.00, top: [20, 36, 62], bot: [120, 146, 170] },// clear
];

function skyAt(t) {
  let a = SKIES[0], b = SKIES[SKIES.length - 1];
  for (let i = 0; i < SKIES.length - 1; i++) {
    if (t >= SKIES[i].at && t <= SKIES[i + 1].at) { a = SKIES[i]; b = SKIES[i + 1]; break; }
  }
  const k = b.at === a.at ? 0 : (t - a.at) / (b.at - a.at);
  const mix = (p, q) => p.map((v, i) => Math.round(lerp(v, q[i], k)));
  return { top: mix(a.top, b.top), bot: mix(a.bot, b.bot) };
}
const rgb = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;

export class World {
  constructor(canvas, places, opts = {}) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.places = places;                 // [{x, kind, title, ...}]
    this.onOpen = opts.onOpen || (() => {});
    this.onMove = opts.onMove || (() => {});
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.camera = 0;
    this.target = 0;
    this.velocity = 0;
    this.width = places.length ? places[places.length - 1].x + 900 : 2000;

    this.noiseFar = makeNoise(SEED);
    this.noiseMid = makeNoise(SEED + 991);
    this.noiseNear = makeNoise(SEED + 4421);
    this.drops = [];
    this.stars = Array.from({ length: 150 }, () => {
      const r = rng(Math.random() * 1e9);
      return { x: r() * 4000, y: r() * 0.55, s: r() * 1.4 + 0.25, tw: r() * 6.28 };
    });

    this.hover = null;
    this.t = 0;
    this.dragging = false;
    this.ready = false;

    this._bind();
    this.resize();
  }

  /* --------------------------------------------------------------- input */

  _bind() {
    const cv = this.cv;
    let last = 0, lastT = 0;

    const down = (x) => {
      this.dragging = true;
      this.velocity = 0;
      last = x; lastT = performance.now();
      cv.classList.add("dragging");
    };
    const move = (x) => {
      if (!this.dragging) return;
      const dx = x - last;
      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      this.target = clamp(this.target - dx, 0, this.width - this.vw * 0.6);
      this.velocity = (-dx / dt) * 16;
      last = x; lastT = now;
    };
    const up = () => {
      this.dragging = false;
      cv.classList.remove("dragging");
    };

    cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); down(e.clientX); });
    cv.addEventListener("pointermove", (e) => {
      if (this.dragging) move(e.clientX);
      else this._hitTest(e.clientX, e.clientY);
    });
    cv.addEventListener("pointerup", (e) => {
      // A tap, not a drag: open whatever is under the finger.
      if (Math.abs(this.velocity) < 0.6) this._click(e.clientX, e.clientY);
      up();
    });
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("pointerleave", up);

    // A wheel or a trackpad should travel too - sideways or vertically.
    cv.addEventListener("wheel", (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      this.target = clamp(this.target + d * 1.3, 0, this.width - this.vw * 0.6);
    }, { passive: false });

    addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 900 : 260;
      if (e.key === "ArrowRight") this.target = clamp(this.target + step, 0, this.width - this.vw * 0.6);
      else if (e.key === "ArrowLeft") this.target = clamp(this.target - step, 0, this.width - this.vw * 0.6);
      else if (e.key === "Home") this.target = 0;
      else if (e.key === "End") this.target = this.width - this.vw * 0.6;
      else return;
      e.preventDefault();
    });

    addEventListener("resize", () => this.resize());
  }

  _screenX(place) { return place.x - this.camera; }

  _hitAt(cx, cy) {
    for (const p of this.places) {
      const sx = this._screenX(p);
      if (sx < -140 || sx > this.vw + 140) continue;
      const top = this.groundY - p.height;
      if (Math.abs(cx - sx) < 46 && cy > top - 46 && cy < this.groundY + 18) return p;
    }
    return null;
  }
  _hitTest(cx, cy) {
    const hit = this._hitAt(cx, cy);
    this.hover = hit;
    this.cv.style.cursor = hit ? "pointer" : (this.dragging ? "grabbing" : "grab");
  }
  _click(cx, cy) {
    const hit = this._hitAt(cx, cy);
    if (hit) this.onOpen(hit);
  }

  /** Centre the view on a place, used by deep links and the brand button. */
  goTo(x, instant = false) {
    this.target = clamp(x - this.vw * 0.38, 0, Math.max(0, this.width - this.vw * 0.6));
    if (instant) this.camera = this.target;
  }

  /* -------------------------------------------------------------- layout */

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.vw = innerWidth;
    this.vh = innerHeight;
    this.cv.width = Math.floor(this.vw * dpr);
    this.cv.height = Math.floor(this.vh * dpr);
    this.cv.style.width = this.vw + "px";
    this.cv.style.height = this.vh + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.groundY = Math.round(this.vh * 0.74);
    this._seedRain();
  }

  _seedRain() {
    const n = this.reduced ? 0 : Math.round((this.vw * this.vh) / 11000);
    const r = rng(SEED + 7);
    this.drops = Array.from({ length: n }, () => ({
      x: r() * this.vw, y: r() * this.vh,
      len: 9 + r() * 20, sp: 7 + r() * 11, o: 0.1 + r() * 0.3,
    }));
  }

  /* ------------------------------------------------------------- drawing */

  _ridge(noise, scale, amp, baseY, colour, parallax) {
    const { ctx } = this;
    const off = this.camera * parallax;
    ctx.beginPath();
    ctx.moveTo(0, this.vh);
    const step = 7;
    for (let sx = 0; sx <= this.vw + step; sx += step) {
      const wx = (sx + off) / scale;
      const y = baseY - fbm(noise, wx, 4) * amp;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(this.vw, this.vh);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  }

  /** The same curve as _ridge, stroked instead of filled: a rim of light. */
  _ridgeLine(noise, scale, amp, baseY, colour, parallax) {
    const { ctx } = this;
    const off = this.camera * parallax;
    ctx.beginPath();
    const step = 7;
    for (let sx = 0; sx <= this.vw + step; sx += step) {
      const y = baseY - fbm(noise, (sx + off) / scale, 4) * amp;
      sx === 0 ? ctx.moveTo(sx, y) : ctx.lineTo(sx, y);
    }
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  _place(p) {
    const { ctx } = this;
    const sx = this._screenX(p);
    if (sx < -160 || sx > this.vw + 160) return;

    const top = this.groundY - p.height;
    const near = this.hover === p;
    const tint = p.kind === "milestone" ? "#8ea4c0"
      : p.featured ? "#4fc3f7" : "#ffb74d";

    // the post
    ctx.strokeStyle = "rgba(220,232,248,0.30)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, this.groundY);
    ctx.lineTo(sx, top);
    ctx.stroke();

    // a lamp at the top, brighter when you are on it
    const pulse = this.reduced ? 1 : 0.78 + Math.sin(this.t * 0.0021 + p.x) * 0.22;
    const r = (p.kind === "milestone" ? 5 : p.featured ? 9 : 7) * (near ? 1.5 : 1);
    const glow = ctx.createRadialGradient(sx, top, 0, sx, top, r * 7);
    glow.addColorStop(0, tint + "cc");
    glow.addColorStop(1, tint + "00");
    ctx.globalAlpha = pulse * (near ? 0.95 : 0.6);
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, top, r * 7, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = tint;
    ctx.beginPath(); ctx.arc(sx, top, r, 0, 6.2832); ctx.fill();

    // its base on the ground
    ctx.fillStyle = "rgba(10,16,26,0.75)";
    ctx.beginPath(); ctx.ellipse(sx, this.groundY, 22, 5, 0, 0, 6.2832); ctx.fill();

    // light pooling on the ground beneath the lamp
    const pool = ctx.createRadialGradient(sx, this.groundY, 0, sx, this.groundY, 90);
    pool.addColorStop(0, tint + "22");
    pool.addColorStop(1, tint + "00");
    ctx.fillStyle = pool;
    ctx.fillRect(sx - 90, this.groundY - 10, 180, 70);

    // The label sits well clear of the lamp. Sub-line under the pill, both
    // above the light, or the glow washes the text out.
    const font = getComputedStyle(document.body).fontFamily;
    const subY = top - r - 16;
    const pillY = subY - 20;

    if (p.sub) {
      ctx.font = `500 11px ${font}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(148,163,184,0.78)";
      ctx.fillText(p.sub, sx, subY);
    }

    ctx.font = `${p.kind === "milestone" ? 500 : 620} ${near ? 15 : 13.5}px ${font}`;
    ctx.textAlign = "center";
    const w = ctx.measureText(p.title).width;
    ctx.fillStyle = "rgba(7,11,18,0.78)";
    ctx.beginPath();
    ctx.roundRect(sx - w / 2 - 12, pillY - 16, w + 24, 26, 999);
    ctx.fill();
    ctx.strokeStyle = near ? tint + "66" : "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = near ? "#ffffff" : "rgba(233,238,247,0.9)";
    ctx.fillText(p.title, sx, pillY + 2);
  }

  frame(dt) {
    const { ctx } = this;
    this.t += dt;

    // ease the camera, and coast when the finger lifts
    if (!this.dragging) {
      this.target = clamp(this.target + this.velocity, 0, Math.max(0, this.width - this.vw * 0.6));
      this.velocity *= 0.93;
      if (Math.abs(this.velocity) < 0.02) this.velocity = 0;
    }
    this.camera += (this.target - this.camera) * (this.reduced ? 1 : 0.11);

    const journey = clamp(this.camera / Math.max(1, this.width - this.vw * 0.6), 0, 1);
    const sky = skyAt(journey);

    const g = ctx.createLinearGradient(0, 0, 0, this.groundY);
    g.addColorStop(0, rgb(sky.top));
    g.addColorStop(1, rgb(sky.bot));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.vw, this.groundY);

    // stars, fading out as the sky brightens
    const starAlpha = clamp(1 - journey * 1.5, 0, 1) * 0.8;
    if (starAlpha > 0.01) {
      for (const s of this.stars) {
        const sx = ((s.x - this.camera * 0.04) % 4000 + 4000) % 4000;
        if (sx > this.vw) continue;
        const tw = this.reduced ? 1 : 0.55 + Math.sin(this.t * 0.001 + s.tw) * 0.45;
        ctx.globalAlpha = starAlpha * tw;
        ctx.fillStyle = "#dbe7f8";
        ctx.fillRect(sx, s.y * this.groundY * 0.8, s.s, s.s);
      }
      ctx.globalAlpha = 1;
    }

    this._ridge(this.noiseFar, 420, this.vh * 0.26, this.groundY + 10,
                rgb(sky.top.map((v) => v + 16), 0.85), 0.16);
    this._ridge(this.noiseMid, 230, this.vh * 0.17, this.groundY + 14,
                rgb(sky.top.map((v) => Math.max(0, v - 4)), 0.95), 0.38);

    // rain: heaviest through the middle of the journey
    if (!this.reduced) {
      const wet = clamp(Math.sin(journey * Math.PI) * 1.25, 0, 1);
      ctx.strokeStyle = `rgba(190,215,245,${0.30 * wet})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const d of this.drops) {
        d.y += d.sp * wet * (dt / 16);
        d.x -= d.sp * 0.26 * wet * (dt / 16);
        if (d.y > this.groundY) { d.y = -20; d.x = Math.random() * this.vw; }
        if (d.x < -20) d.x = this.vw + 20;
        if (wet > 0.02) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 2.5, d.y + d.len * wet); }
      }
      ctx.stroke();
    }

    // the ground, and the path along it
    const gg = ctx.createLinearGradient(0, this.groundY - 10, 0, this.vh);
    gg.addColorStop(0, "#0b1119");
    gg.addColorStop(1, "#05080d");
    ctx.fillStyle = gg;
    ctx.fillRect(0, this.groundY, this.vw, this.vh - this.groundY);
    ctx.strokeStyle = "rgba(120,160,210,0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, this.groundY + 0.5); ctx.lineTo(this.vw, this.groundY + 0.5); ctx.stroke();

    // distance markers on the path, so the drag has texture
    ctx.fillStyle = "rgba(120,160,210,0.16)";
    const spacing = 120;
    const first = Math.floor(this.camera / spacing) * spacing;
    for (let wx = first; wx < this.camera + this.vw + spacing; wx += spacing) {
      ctx.fillRect(wx - this.camera, this.groundY + 12, 14, 1);
    }

    for (const p of this.places) this._place(p);

    // A near bank in front of everything. Frames the scene, gives the drag
    // something fast-moving to read against, and fills what was dead space.
    // Its crest has to rise well into the frame or it draws off-screen and
    // the bottom of the page goes back to being a black band.
    this._ridge(this.noiseNear, 170, this.vh * 0.17, this.vh + 24, "#03060a", 1.35);
    this._ridgeLine(this.noiseNear, 170, this.vh * 0.17, this.vh + 24,
                    "rgba(120,160,210,0.16)", 1.35);

    this.onMove(journey, this.camera);
    this.ready = true;
  }

  start() {
    let prev = performance.now();
    const loop = (now) => {
      const dt = Math.min(48, now - prev);
      prev = now;
      this.frame(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
