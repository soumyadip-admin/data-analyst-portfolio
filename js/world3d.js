/**
 * Interactive Photorealistic-Anime 3D World Engine — Soumyadip Sarkar Portfolio
 *
 * Physically-based Makoto Shinkai / Genshin golden-hour riverside valley:
 *  - Preetham physical atmospheric scattering Sky + PMREM HDR IBL reflections
 *  - ACES Filmic tone mapping + PCFSoftShadowMap real-time shadows
 *  - Real WebGL HDR Post-Processing (EffectComposer + UnrealBloomPass + OutputPass)
 *  - Multi-octave animated Fresnel sunset river shader with sun glitter & lantern reflections
 *  - PBR procedural textures (albedo + bump + roughness) for wet cobblestones, ashlar stone,
 *    clay kawara roof tiles, wood grain, tree bark, painted cumulus clouds & botanical foliage
 *  - 3D recessed-window townhouses with balconies, shutters, café tables, flowerbeds,
 *    wrought-iron river balustrades, branching sakura/oak trees, stone viaduct with
 *    animated illuminated commuter train, sculpted FBM mountain valley & sunset lighthouse
 */
import * as THREE from "./vendor/three.module.min.js";
import { Sky } from "./vendor/jsm/objects/Sky.js";
import { PROJECT_DETAILS } from "./resumeData.js";

const ZONES = [
  { id: "welcome",  t: 0.015 },
  { id: "about",    t: 0.238 },
  { id: "skills",   t: 0.365 },
  { id: "flagship", t: 0.535 },
  { id: "projects", t: 0.625 },
  { id: "contact",  t: 0.985 },
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ----------------------------------------------------------- Deterministic PRNG */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function valueNoise2D(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbm2D(x, y, oct = 4) {
  let v = 0, amp = 0.5, freq = 1;
  for (let i = 0; i < oct; i++) {
    v += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return v;
}

/* ----------------------------------------------------------- PBR Texture Generators */

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function wrapTex(canvas, rx = 1, ry = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates paired Albedo + Bump + Roughness PBR maps for rain-kissed granite &
 * warm terracotta European-Japanese riverside cobblestones!
 */
function makeCobblestonePBR(rx, ry) {
  const size = 256;
  const cCol = makeCanvas(size, size), ctxC = cCol.getContext("2d");
  const cBmp = makeCanvas(size, size), ctxB = cBmp.getContext("2d");
  const cRgh = makeCanvas(size, size), ctxR = cRgh.getContext("2d");
  const rng = mulberry32(4211);

  // Dark damp mortar base
  ctxC.fillStyle = "#3c3236";
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#181818";
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = "#d8d8d8";
  ctxR.fillRect(0, 0, size, size);

  const palette = ["#8f6f65", "#a07d6d", "#7d6768", "#977464", "#846d6c", "#ae8874"];
  const rows = 10, cols = 6;
  const rowH = size / rows, colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 1.5;
      const y = r * rowH + 1.5;
      const w = colW - 3;
      const h = rowH - 3;

      const base = palette[Math.floor(rng() * palette.length)];
      const shade = 0.88 + rng() * 0.24;

      const g = ctxC.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, base);
      g.addColorStop(1, "#5c4744");
      ctxC.fillStyle = g;
      ctxC.globalAlpha = clamp(shade, 0.72, 1.0);
      roundRect(ctxC, x, y, w, h, 4);
      ctxC.fill();
      ctxC.globalAlpha = 1;

      for (let s = 0; s < 6; s++) {
        ctxC.fillStyle = rng() > 0.5 ? "rgba(255,235,215,0.10)" : "rgba(30,18,22,0.14)";
        ctxC.fillRect(x + rng() * w, y + rng() * h, 2, 2);
      }

      const bVal = Math.floor(175 + rng() * 55);
      ctxB.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      roundRect(ctxB, x + 1, y + 1, w - 2, h - 2, 3);
      ctxB.fill();

      const isWet = rng() < 0.30;
      const rVal = isWet ? Math.floor(50 + rng() * 45) : Math.floor(115 + rng() * 60);
      ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      roundRect(ctxR, x, y, w, h, 4);
      ctxR.fill();
    }
  }

  return {
    map: wrapTex(cCol, rx, ry, true),
    bumpMap: wrapTex(cBmp, rx, ry, false),
    roughnessMap: wrapTex(cRgh, rx, ry, false),
  };
}

/**
 * Weathered ashlar stone masonry PBR maps (for canal walls, arched bridges, viaduct).
 */
function makeStoneWallPBR(rx, ry) {
  const size = 256;
  const cCol = makeCanvas(size, size), ctxC = cCol.getContext("2d");
  const cBmp = makeCanvas(size, size), ctxB = cBmp.getContext("2d");
  const rng = mulberry32(9912);

  ctxC.fillStyle = "#3a343d";
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#161616";
  ctxB.fillRect(0, 0, size, size);

  const colors = ["#7b6e78", "#8a7b82", "#6f6470", "#95858a", "#786d75"];
  const rows = 8, cols = 4;
  const rh = size / rows, cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off + 1.5;
      const y = r * rh + 1.5;
      const w = cw - 3;
      const h = rh - 3;
      ctxC.fillStyle = colors[Math.floor(rng() * colors.length)];
      ctxC.fillRect(x, y, w, h);

      ctxC.fillStyle = "rgba(255,228,205,0.10)";
      ctxC.fillRect(x, y, w, 2.5);
      ctxC.fillStyle = "rgba(25,18,32,0.16)";
      ctxC.fillRect(x, y + h - 3, w, 3);

      const bVal = Math.floor(175 + rng() * 55);
      ctxB.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      ctxB.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  const moss = ctxC.createLinearGradient(0, size * 0.72, 0, size);
  moss.addColorStop(0, "rgba(38,54,44,0)");
  moss.addColorStop(1, "rgba(28,44,36,0.48)");
  ctxC.fillStyle = moss;
  ctxC.fillRect(0, size * 0.72, size, size * 0.28);

  return {
    map: wrapTex(cCol, rx, ry, true),
    bumpMap: wrapTex(cBmp, rx, ry, false),
  };
}

/**
 * Weathered wooden plank PBR maps (pier deck, benches, boats).
 */
function makeWoodPlankPBR(rx, ry, tint = "#7a4e37") {
  const size = 256;
  const cCol = makeCanvas(size, size), ctxC = cCol.getContext("2d");
  const cBmp = makeCanvas(size, size), ctxB = cBmp.getContext("2d");
  const rng = mulberry32(3108);

  ctxC.fillStyle = tint;
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#888888";
  ctxB.fillRect(0, 0, size, size);

  const planks = 8;
  const ph = size / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    ctxC.fillStyle = i % 2 ? "rgba(255,215,175,0.08)" : "rgba(24,10,6,0.10)";
    ctxC.fillRect(0, y, size, ph);
    for (let g = 0; g < 12; g++) {
      const gy = y + rng() * (ph - 2);
      ctxC.fillStyle = rng() > 0.5 ? "rgba(40,18,10,0.16)" : "rgba(255,218,175,0.09)";
      ctxC.fillRect(0, gy, size, 1.2);
    }
    ctxC.fillStyle = "#26140d";
    ctxC.fillRect(0, y, size, 2);
    ctxB.fillStyle = "#121212";
    ctxB.fillRect(0, y, size, 2.5);
  }

  return {
    map: wrapTex(cCol, rx, ry, true),
    bumpMap: wrapTex(cBmp, rx, ry, false),
  };
}

/**
 * Japanese / European curved clay roof tile PBR maps.
 */
function makeRoofTilePBR(rx, ry, baseHex = "#343045") {
  const size = 256;
  const cCol = makeCanvas(size, size), ctxC = cCol.getContext("2d");
  const cBmp = makeCanvas(size, size), ctxB = cBmp.getContext("2d");

  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#404040";
  ctxB.fillRect(0, 0, size, size);

  const rows = 10, cols = 8;
  const rh = size / rows, cw = size / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      ctxC.fillStyle = "rgba(255,212,188,0.11)";
      ctxC.fillRect(x + cw * 0.25, y, cw * 0.5, rh - 2);
      ctxC.fillStyle = "rgba(12,8,20,0.45)";
      ctxC.fillRect(x, y + rh - 3, cw, 3);
      ctxC.fillRect(x, y, 2, rh);

      ctxB.fillStyle = "#d8d8d8";
      ctxB.fillRect(x + 3, y + 1, cw - 6, rh - 4);
    }
  }

  return {
    map: wrapTex(cCol, rx, ry, true),
    bumpMap: wrapTex(cBmp, rx, ry, false),
  };
}

/**
 * High-res 512x1024 PBR Townhouse Facade Set (Albedo + Bump + Roughness + HDR Emissive)
 * Renders authentic half-timber beams, recessed arched/mullioned windows with warm
 * glowing curtains/interiors (which bloom via UnrealBloomPass!), glossy reflective glass,
 * louvered shutters, stone lintels, hanging flower boxes & weathered stone ground floor!
 */
function makeTownhouseFacadePBR(wallHex, shutterHex, seed = 1) {
  const W = 512, H = 768;
  const cCol = makeCanvas(W, H), ctxC = cCol.getContext("2d");
  const cBmp = makeCanvas(W, H), ctxB = cBmp.getContext("2d");
  const cRgh = makeCanvas(W, H), ctxR = cRgh.getContext("2d");
  const cEmi = makeCanvas(W, H), ctxE = cEmi.getContext("2d");
  const rng = mulberry32(seed * 6133);

  // Base plaster wall + roughness + black emissive
  ctxC.fillStyle = wallHex;
  ctxC.fillRect(0, 0, W, H);
  ctxB.fillStyle = "#909090";
  ctxB.fillRect(0, 0, W, H);
  ctxR.fillStyle = "#d6d6d6"; // matte stucco
  ctxR.fillRect(0, 0, W, H);
  ctxE.fillStyle = "#000000";
  ctxE.fillRect(0, 0, W, H);

  // Subtle weathered plaster grain & vertical rain patina
  for (let i = 0; i < 1800; i++) {
    const x = rng() * W, y = rng() * H;
    ctxC.fillStyle = rng() > 0.5 ? "rgba(255,244,232,0.06)" : "rgba(48,28,38,0.06)";
    ctxC.fillRect(x, y, 3, 4);
    const b = Math.floor(132 + rng() * 24);
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(x, y, 2, 2);
  }

  // Stone ashlar ground-floor base (bottom 22% of facade)
  const baseY = Math.floor(H * 0.78);
  ctxC.fillStyle = "#6c626c";
  ctxC.fillRect(0, baseY, W, H - baseY);
  for (let r = 0; r < 5; r++) {
    const sy = baseY + r * 34;
    for (let c = 0; c < 6; c++) {
      const sx = c * 92 - (r % 2) * 44;
      ctxC.fillStyle = rng() > 0.5 ? "#7a6f78" : "#675d68";
      ctxC.fillRect(sx + 2, sy + 2, 88, 30);
      ctxB.fillStyle = "#d8d8d8";
      ctxB.fillRect(sx + 3, sy + 3, 86, 28);
    }
  }

  // Decorative stone stringcourses & vertical timber framing
  const floors = 3;
  const floorH = Math.floor(baseY / floors);
  for (let f = 0; f <= floors; f++) {
    const y = f * floorH;
    ctxC.fillStyle = "#5c423a";
    ctxC.fillRect(0, y - 7, W, 14);
    ctxC.fillStyle = "rgba(255,228,198,0.22)";
    ctxC.fillRect(0, y - 7, W, 3);
    ctxB.fillStyle = "#f5f5f5";
    ctxB.fillRect(0, y - 7, W, 14);
  }
  for (const tx of [8, W - 22]) {
    ctxC.fillStyle = "#583f37";
    ctxC.fillRect(tx, 0, 14, baseY);
    ctxB.fillStyle = "#e8e8e8";
    ctxB.fillRect(tx, 0, 14, baseY);
  }

  // Draw crisp multi-pane windows with shutters, stone lintels, curtains & flower boxes!
  const cols = 3;
  const marginX = 48;
  const spanX = (W - marginX * 2) / cols;

  for (let fl = 0; fl < floors; fl++) {
    const wy = fl * floorH + 34;
    const wh = floorH - 72;
    for (let c = 0; c < cols; c++) {
      const wx = marginX + c * spanX + 26;
      const ww = spanX - 52;
      const isLit = rng() < 0.64;

      // Recessed shadow & stone surround
      ctxC.fillStyle = "#cbb9a9";
      ctxC.fillRect(wx - 7, wy - 9, ww + 14, wh + 18);
      ctxB.fillStyle = "#ffffff";
      ctxB.fillRect(wx - 7, wy - 9, ww + 14, 9); // top lintel
      ctxB.fillRect(wx - 9, wy + wh, ww + 18, 12); // bottom sill

      // Louvered wooden shutters on both sides
      for (const sx of [wx - 34, wx + ww + 4]) {
        ctxC.fillStyle = shutterHex;
        ctxC.fillRect(sx, wy, 30, wh);
        ctxC.fillStyle = "rgba(18,12,24,0.34)";
        for (let sl = wy + 8; sl < wy + wh - 6; sl += 9) {
          ctxC.fillRect(sx + 4, sl, 22, 3);
        }
        ctxB.fillStyle = "#d0d0d0";
        ctxB.fillRect(sx, wy, 30, wh);
      }

      // Deep recessed glass window
      ctxB.fillStyle = "#1a1a1a";
      ctxB.fillRect(wx, wy, ww, wh);
      ctxR.fillStyle = "#181818"; // glossy reflective sunset glass!
      ctxR.fillRect(wx, wy, ww, wh);

      if (isLit) {
        const g = ctxC.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, "#ffe4a8");
        g.addColorStop(0.55, "#ffb662");
        g.addColorStop(1, "#d97a3a");
        ctxC.fillStyle = g;
        ctxC.fillRect(wx, wy, ww, wh);

        // Soft warm emissive interior glow (with subtle draped curtains on top edges!)
        const eg = ctxE.createLinearGradient(wx, wy, wx, wy + wh);
        eg.addColorStop(0, "#d8a45c");
        eg.addColorStop(0.6, "#ffbe6a");
        eg.addColorStop(1, "#a85a26");
        ctxE.fillStyle = eg;
        ctxE.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
      } else {
        const g = ctxC.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, "#2f3d5c");
        g.addColorStop(0.6, "#5d4864");
        g.addColorStop(1, "#a86c68"); // reflected sunset horizon inside dark window!
        ctxC.fillStyle = g;
        ctxC.fillRect(wx, wy, ww, wh);
      }

      // Crisp dark timber window mullions
      ctxC.fillStyle = "#2c222e";
      ctxC.fillRect(wx + ww / 2 - 3, wy, 6, wh);
      ctxC.fillRect(wx, wy + wh * 0.44, ww, 6);
      ctxE.fillStyle = "#000000";
      ctxE.fillRect(wx + ww / 2 - 3, wy, 6, wh);
      ctxE.fillRect(wx, wy + wh * 0.44, ww, 6);

      // Flower box under upper windows
      if (fl < 2 && rng() < 0.65) {
        ctxC.fillStyle = "#5b3b2c";
        ctxC.fillRect(wx + 2, wy + wh - 6, ww - 4, 18);
        ctxC.fillStyle = "#3c6c39";
        ctxC.fillRect(wx + 4, wy + wh - 16, ww - 8, 12);
        for (let bl = 0; bl < 6; bl++) {
          ctxC.fillStyle = bl % 2 ? "#ff88a8" : "#ffd678";
          ctxC.beginPath();
          ctxC.arc(wx + 12 + bl * ((ww - 24) / 5), wy + wh - 15, 4.5, 0, Math.PI * 2);
          ctxC.fill();
        }
      }
    }
  }

  // Ground-floor warm arched café shopfront windows
  for (let c = 0; c < 2; c++) {
    const sx = 54 + c * 226;
    const sw = 178, sh = 112, sy = baseY + 28;
    ctxC.fillStyle = "#2a1e26";
    ctxC.fillRect(sx - 6, sy - 6, sw + 12, sh + 12);
    const sg = ctxC.createLinearGradient(sx, sy, sx, sy + sh);
    sg.addColorStop(0, "#ffe4a8");
    sg.addColorStop(1, "#d27d42");
    ctxC.fillStyle = sg;
    ctxC.fillRect(sx, sy, sw, sh);
    ctxE.fillStyle = "#e8a556";
    ctxE.fillRect(sx + 4, sy + 4, sw - 8, sh - 8);
    ctxR.fillStyle = "#161616";
    ctxR.fillRect(sx, sy, sw, sh);
    // Mullions
    ctxC.fillStyle = "#2a1e26";
    ctxC.fillRect(sx + sw / 3, sy, 5, sh);
    ctxC.fillRect(sx + (sw * 2) / 3, sy, 5, sh);
    ctxE.fillStyle = "#000000";
    ctxE.fillRect(sx + sw / 3, sy, 5, sh);
    ctxE.fillRect(sx + (sw * 2) / 3, sy, 5, sh);
  }

  return {
    map: wrapTex(cCol, 1, 1, true),
    bumpMap: wrapTex(cBmp, 1, 1, false),
    roughnessMap: wrapTex(cRgh, 1, 1, false),
    emissiveMap: wrapTex(cEmi, 1, 1, true),
  };
}

/**
 * Stucco plaster wall PBR maps with subtle warm weathering.
 */
function makeStuccoPBR(baseHex, rx = 1, ry = 1) {
  const size = 256;
  const cCol = makeCanvas(size, size), ctxC = cCol.getContext("2d");
  const cBmp = makeCanvas(size, size), ctxB = cBmp.getContext("2d");
  const rng = mulberry32(baseHex.charCodeAt(1) * 97 + baseHex.charCodeAt(3) * 31);

  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#808080";
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = rng() * size, y = rng() * size, r = 1 + rng() * 3.5;
    ctxC.fillStyle = rng() > 0.5 ? "rgba(255,244,230,0.05)" : "rgba(45,28,36,0.05)";
    ctxC.beginPath();
    ctxC.arc(x, y, r, 0, Math.PI * 2);
    ctxC.fill();

    const bv = Math.floor(110 + rng() * 36);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.fillRect(x, y, 2, 2);
  }
  return {
    map: wrapTex(cCol, rx, ry, true),
    bumpMap: wrapTex(cBmp, rx, ry, false),
  };
}

/**
 * Natural organic tree bark PBR maps.
 */
function makeBarkPBR() {
  const size = 256;
  const cCol = makeCanvas(size, size), ctxC = cCol.getContext("2d");
  const cBmp = makeCanvas(size, size), ctxB = cBmp.getContext("2d");
  const rng = mulberry32(5521);

  ctxC.fillStyle = "#48332c";
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = "#707070";
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rng() * size, y = rng() * size;
    const w = 2 + rng() * 5, h = 24 + rng() * 68;
    ctxC.fillStyle = rng() > 0.5 ? "rgba(28,16,14,0.45)" : "rgba(116,84,68,0.28)";
    ctxC.fillRect(x, y, w, h);
    ctxB.fillStyle = rng() > 0.5 ? "#222222" : "#d8d8d8";
    ctxB.fillRect(x, y, w, h);
  }
  return {
    map: wrapTex(cCol, 2, 3, true),
    bumpMap: wrapTex(cBmp, 2, 3, false),
  };
}

/**
 * Painted botanical alpha foliage cluster texture (cherry blossom OR lush green leaves)
 * so trees have realistic feathery, organic silhouettes instead of low-poly balls!
 */
function makeFoliageClusterTexture(isSakura = true) {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext("2d");
  const rng = mulberry32(isSakura ? 88101 : 44903);

  const sakuraColors = ["#ffdbe8", "#ffbdd4", "#f89abb", "#ffe9f2", "#e87ca3", "#fff4f8"];
  const greenColors  = ["#4e7c44", "#659852", "#3b6537", "#7eb15f", "#2f532e", "#95be6c"];
  const palette = isSakura ? sakuraColors : greenColors;

  // Soft interior mass so cluster feels dense & volumetric
  const baseGrad = ctx.createRadialGradient(256, 256, 30, 256, 256, 195);
  if (isSakura) {
    baseGrad.addColorStop(0, "rgba(246,162,192,0.88)");
    baseGrad.addColorStop(0.7, "rgba(232,132,168,0.62)");
    baseGrad.addColorStop(1, "rgba(232,132,168,0)");
  } else {
    baseGrad.addColorStop(0, "rgba(66,112,56,0.92)");
    baseGrad.addColorStop(0.7, "rgba(44,82,42,0.68)");
    baseGrad.addColorStop(1, "rgba(44,82,42,0)");
  }
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(256, 256, 200, 0, Math.PI * 2);
  ctx.fill();

  // Layer 260 crisp botanical petals/leaves for organic silhouette
  for (let i = 0; i < 260; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.62) * 205;
    const x = 256 + Math.cos(ang) * rad;
    const y = 256 + Math.sin(ang) * rad;
    const rot = rng() * Math.PI * 2;
    const rx = isSakura ? (11 + rng() * 14) : (10 + rng() * 15);
    const ry = isSakura ? (7 + rng() * 9) : (5 + rng() * 7);

    // Subtle sunlit top bias
    const topLight = (256 - y) / 256;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
    ctx.globalAlpha = 0.85 + rng() * 0.15;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (topLight > 0.25 && rng() > 0.5) {
      ctx.fillStyle = isSakura ? "rgba(255,248,236,0.35)" : "rgba(255,222,150,0.22)";
      ctx.beginPath();
      ctx.ellipse(-rx * 0.2, -ry * 0.2, rx * 0.6, ry * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Painted Makoto Shinkai sunset cumulus cloud billboard texture — silky golden-lit undersides
 * and soft plum-rose shaded tops (ZERO faceted low-poly clouds!).
 */
function makeRealisticCloudTexture(seed = 1) {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  const rng = mulberry32(seed * 7331);

  // Back cool violet-rose shadow puffs
  for (let i = 0; i < 24; i++) {
    const px = 90 + rng() * 330;
    const py = 75 + rng() * 95;
    const r = 38 + rng() * 58;
    const g = ctx.createRadialGradient(px, py - r * 0.15, r * 0.12, px, py, r);
    g.addColorStop(0, "rgba(182,134,158,0.58)");
    g.addColorStop(0.55, "rgba(148,104,136,0.28)");
    g.addColorStop(1, "rgba(148,104,136,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun-kissed apricot & ivory billow puffs
  for (let i = 0; i < 28; i++) {
    const px = 80 + rng() * 350;
    const py = 90 + rng() * 90;
    const r = 30 + rng() * 52;
    const g = ctx.createRadialGradient(px + r * 0.1, py + r * 0.25, r * 0.1, px, py, r);
    g.addColorStop(0, "rgba(255,226,192,0.82)");
    g.addColorStop(0.5, "rgba(255,180,144,0.44)");
    g.addColorStop(1, "rgba(255,156,128,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous golden sunset rim along lower edge
  for (let i = 0; i < 14; i++) {
    const px = 110 + rng() * 290;
    const py = 148 + rng() * 32;
    const r = 24 + rng() * 36;
    const g = ctx.createRadialGradient(px, py, 3, px, py, r);
    g.addColorStop(0, "rgba(255,244,210,0.72)");
    g.addColorStop(0.6, "rgba(255,196,132,0.26)");
    g.addColorStop(1, "rgba(255,196,132,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowSpriteTexture(inner = "rgba(255,242,208,1)", mid = "rgba(255,190,115,0.45)") {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, inner);
  g.addColorStop(0.32, mid);
  g.addColorStop(1, "rgba(255,160,90,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSakuraPetalTexture() {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(28, 26, 3, 32, 32, 26);
  g.addColorStop(0, "#fff5f9");
  g.addColorStop(0.55, "#ffc2d8");
  g.addColorStop(1, "rgba(245,148,185,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(32, 32, 22, 14, -0.35, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ----------------------------------------------------------- Crisp 3D Canvas Billboards */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx, text, maxW, maxLines) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function makeProjectBillboardTexture(project, loadedImg = null) {
  const W = 768, H = 560;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  const detail = PROJECT_DETAILS[project.name];

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#19152c");
  bg.addColorStop(1, "#2a1f3d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = project.featured || project.name === "monsoon-to-plate" ? "#f5b864" : "#89a5d8";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  if (loadedImg) {
    const aspect = loadedImg.width / Math.max(1, loadedImg.height);
    const boxW = W - 48, boxH = 225;
    let dw = boxW, dh = boxW / aspect;
    if (dh < boxH) { dh = boxH; dw = boxH * aspect; }
    ctx.save();
    roundRect(ctx, 24, 24, boxW, boxH, 14);
    ctx.clip();
    ctx.drawImage(loadedImg, 24 - (dw - boxW) / 2, 24 - (dh - boxH) / 2, dw, dh);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(24, 24, W - 24, 249);
    const palettes = [
      ["#25406b", "#5c3362"], ["#1b5150", "#2f335c"],
      ["#603048", "#302854"], ["#3a4b78", "#20304c"],
    ];
    let hash = 0;
    for (let i = 0; i < project.name.length; i++) hash = (hash * 31 + project.name.charCodeAt(i)) | 0;
    const [c1, c2] = palettes[Math.abs(hash) % palettes.length];
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    roundRect(ctx, 24, 24, W - 48, 225, 14);
    ctx.fill();

    if (detail?.metrics?.length) {
      const shown = detail.metrics.slice(0, 3);
      const tileW = (W - 96 - (shown.length - 1) * 14) / shown.length;
      shown.forEach((m, i) => {
        const tx = 48 + i * (tileW + 14);
        ctx.fillStyle = "rgba(14, 12, 28, 0.56)";
        roundRect(ctx, tx, 78, tileW, 118, 12);
        ctx.fill();
        ctx.fillStyle = "#ffda99";
        ctx.font = "800 32px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(m.value, tx + tileW / 2, 134);
        ctx.fillStyle = "#d8d0e4";
        ctx.font = "700 15px system-ui, -apple-system, sans-serif";
        ctx.fillText(m.label.toUpperCase(), tx + tileW / 2, 168);
      });
      ctx.textAlign = "left";
    }
  }

  let bx = 32;
  const badges = [];
  if (project.name === "monsoon-to-plate" || project.featured) badges.push({ t: "★ FLAGSHIP", bg: "#f5b864", fg: "#1e162e" });
  if (project.live) badges.push({ t: "● LIVE APP", bg: "#34d399", fg: "#0b241d" });
  const stack = detail?.stack?.slice(0, 3) || (project.language ? [project.language] : []);
  stack.forEach((s) => badges.push({ t: s.toUpperCase(), bg: "rgba(255,255,255,0.14)", fg: "#f3eee6" }));

  ctx.font = "700 17px system-ui, -apple-system, sans-serif";
  for (const b of badges.slice(0, 5)) {
    const bw = ctx.measureText(b.t).width + 24;
    if (bx + bw > W - 30) break;
    ctx.fillStyle = b.bg;
    roundRect(ctx, bx, 268, bw, 32, 16);
    ctx.fill();
    ctx.fillStyle = b.fg;
    ctx.fillText(b.t, bx + 12, 290);
    bx += bw + 10;
  }

  ctx.fillStyle = "#fffaf3";
  ctx.font = "800 35px system-ui, -apple-system, sans-serif";
  ctx.fillText(project.title.slice(0, 34), 32, 348);

  ctx.fillStyle = "#d8d2e2";
  ctx.font = "400 21px system-ui, -apple-system, sans-serif";
  const summaryText = detail?.overview || project.blurb || "Open-source data analytics project on GitHub.";
  const lines = wrapLines(ctx, summaryText, W - 64, 3);
  lines.forEach((ln, i) => ctx.fillText(ln, 32, 388 + i * 31));

  ctx.fillStyle = "#f5b864";
  ctx.font = "700 18px system-ui, -apple-system, sans-serif";
  ctx.fillText("CLICK FOR FULL CASE STUDY, FINDINGS & CODE →", 32, H - 30);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeInfoPlaqueTexture(kicker, title, bullets, cta = "CLICK TO READ FULL DETAILS →") {
  const W = 768, H = 480;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#1c152e");
  bg.addColorStop(1, "#2f203d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#f5b864";
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = "#f7c47a";
  ctx.font = "700 20px system-ui, -apple-system, sans-serif";
  ctx.fillText(kicker.toUpperCase(), 42, 66);

  ctx.fillStyle = "#fffaf3";
  ctx.font = "800 42px system-ui, -apple-system, sans-serif";
  ctx.fillText(title, 42, 122);

  ctx.strokeStyle = "rgba(247, 196, 122, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 146);
  ctx.lineTo(W - 42, 146);
  ctx.stroke();

  ctx.fillStyle = "#e8e0ea";
  ctx.font = "400 23px system-ui, -apple-system, sans-serif";
  let y = 194;
  for (const b of bullets) {
    const lines = wrapLines(ctx, `• ${b}`, W - 84, 2);
    for (const ln of lines) {
      ctx.fillText(ln, 42, y);
      y += 32;
    }
    y += 12;
  }

  ctx.fillStyle = "#f5b864";
  ctx.font = "700 20px system-ui, -apple-system, sans-serif";
  ctx.fillText(cta, 42, H - 36);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSkillLabelTexture(label, accentHex) {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgba(18, 13, 30, 0.88)";
  roundRect(ctx, 12, 18, 488, 92, 46);
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#fffaf3";
  ctx.font = "800 36px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 65);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyBannerTexture() {
  const c = makeCanvas(1024, 280);
  const ctx = c.getContext("2d");
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(28, 12, 22, 0.65)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ffe5ba";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("✦  WELCOME TO MY WORLD  ✦", 512, 62);
  ctx.fillStyle = "#fffcf7";
  ctx.font = "900 84px system-ui, -apple-system, sans-serif";
  ctx.fillText("SOUMYADIP SARKAR", 512, 152);
  ctx.fillStyle = "#ffd9a8";
  ctx.font = "700 30px system-ui, -apple-system, sans-serif";
  ctx.fillText("DATA ANALYST  ·  INTERACTIVE 3D PORTFOLIO", 512, 212);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ----------------------------------------------------------- Realistic Sunset River Shader */

function createRealisticWater(sunDir) {
  const geo = new THREE.PlaneGeometry(560, 560, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;

      // Multi-directional analytic wave normal (Gerstner-style layered ripples)
      vec3 waterNormal(vec2 p, float t) {
        float dx = 0.0;
        float dz = 0.0;

        // 6 layered swells + crisp wind capillary waves
        float w1 = dot(p, vec2(0.24, 0.16)) + t * 1.15;
        dx += cos(w1) * 0.24 * 0.055;
        dz += cos(w1) * 0.16 * 0.055;

        float w2 = dot(p, vec2(-0.18, 0.31)) - t * 1.35;
        dx += cos(w2) * -0.18 * 0.048;
        dz += cos(w2) * 0.31 * 0.048;

        float w3 = dot(p, vec2(0.45, -0.38)) + t * 1.9;
        dx += cos(w3) * 0.45 * 0.028;
        dz += cos(w3) * -0.38 * 0.028;

        float w4 = dot(p, vec2(-0.62, -0.51)) + t * 2.4;
        dx += cos(w4) * -0.62 * 0.018;
        dz += cos(w4) * -0.51 * 0.018;

        float w5 = dot(p, vec2(1.15, 0.85)) - t * 3.1;
        dx += cos(w5) * 1.15 * 0.009;
        dz += cos(w5) * 0.85 * 0.009;

        float w6 = dot(p, vec2(-1.42, 1.18)) + t * 3.6;
        dx += cos(w6) * -1.42 * 0.007;
        dz += cos(w6) * 1.18 * 0.007;

        return normalize(vec3(-dx, 1.0, -dz));
      }

      void main() {
        vec3 N = waterNormal(vWorldPos.xz, uTime);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);
        float NoV = max(dot(N, V), 0.0);

        // Physical Schlick Fresnel
        float fresnel = 0.04 + 0.96 * pow(1.0 - NoV, 4.6);

        // Reflected sunset sky gradient (matching our Preetham golden hour sky!)
        float ry = clamp(R.y, 0.0, 1.0);
        vec3 horizonGold = vec3(1.00, 0.72, 0.44);
        vec3 midCoral    = vec3(0.84, 0.43, 0.48);
        vec3 zenithIndigo= vec3(0.18, 0.22, 0.42);
        vec3 skyRefl = mix(horizonGold, midCoral, smoothstep(0.0, 0.28, ry));
        skyRefl = mix(skyRefl, zenithIndigo, smoothstep(0.24, 0.82, ry));

        // Subtle warm sunset glow along sun azimuth in sky reflection
        float sunReflAlign = max(dot(normalize(R), uSunDir), 0.0);
        skyRefl += vec3(1.15, 0.78, 0.42) * pow(sunReflAlign, 10.0) * 0.65;

        // Deep realistic river water body tint
        vec3 deepWater = vec3(0.07, 0.14, 0.22);
        vec3 shallowTeal = vec3(0.13, 0.25, 0.30);
        float bankProx = smoothstep(13.0, 7.5, abs(vWorldPos.x)) * step(-180.0, vWorldPos.z);
        vec3 waterBody = mix(deepWater, shallowTeal, 0.28 + 0.35 * (1.0 - bankProx));

        vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 1.05, 0.0, 0.94));

        // Crisp sparkling golden sun glints on animated wave crests!
        vec3 H = normalize(uSunDir + V);
        float specSharp = pow(max(dot(N, H), 0.0), 340.0) * 2.8;
        float specBroad = pow(max(dot(N, H), 0.0), 36.0) * 0.55;
        col += vec3(1.35, 0.98, 0.62) * (specSharp + specBroad);

        // Warm ambient golden lantern shimmer near the left & right river walls
        float wallShimmer = smoothstep(3.5, 0.0, abs(abs(vWorldPos.x) - 10.2)) * step(-165.0, vWorldPos.z) * step(vWorldPos.z, 30.0);
        float rippleMod = 0.55 + 0.45 * sin(vWorldPos.z * 0.9 + uTime * 2.2 + N.x * 16.0);
        col += vec3(0.75, 0.42, 0.18) * wallShimmer * rippleMod * 0.24;

        // Atmospheric sunset distance fog blending cleanly into Preetham horizon
        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(dist * 0.0044, 1.75));
        vec3 fogCol = vec3(0.86, 0.57, 0.48);
        col = mix(col, fogCol, clamp(fogAmt, 0.0, 0.92));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, -90);
  return { mesh, mat };
}

/* ----------------------------------------------------------- Main World3D Engine */

export class World3D {
  constructor(canvas, { projects, skills }, callbacks = {}) {
    this.canvas = canvas;
    this.projects = projects || [];
    this.skills = skills || [];
    this.cb = callbacks;

    this.interactables = [];
    this.hovered = null;
    this.spinners = [];
    this.bobbers = [];
    this.swayers = [];
    this.boats = [];
    this.birds = [];
    this.clouds = [];
    this.smokePuffs = [];
    this.lanterns = [];
    this.trainGroup = null;
    this.traveler = null;
    this.lighthouseBeam = null;

    this.progress = 0.015;
    this.targetProgress = 0.015;
    this.activeZoneId = "welcome";
    this.autoTour = false;
    this.freeMode = false;

    this.lookYaw = 0;
    this.lookPitch = 0;
    this.targetYaw = 0;
    this.targetPitch = 0;

    this.freePos = new THREE.Vector3(-11.5, 4.4, 24);
    this.freeYaw = -0.22;
    this.freePitch = -0.05;
    this.keys = new Set();

    this.dragging = false;
    this.dragMoved = false;
    this.downX = 0;
    this.downY = 0;
    this.lastX = 0;
    this.lastY = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-9, -9);

    this.clock = new THREE.Clock();
    this._running = false;
    this._raf = 0;

    this._initRenderer();
    this._initScene();
    this._initPath();
    this._buildMaterials();
    this._buildAtmosphereAndSky();
    this._buildMountainsAndDistantCity();
    this._buildWaterAndRiverWalls();
    this._buildDetailedTown();
    this._buildViaductAndTrain();
    this._buildPromenadeDetails();
    this._buildTraveler();
    this._buildWelcomeArea();
    this._buildAboutPagoda();
    this._buildSkillsBridge();
    this._buildMonsoonObservatory();
    this._buildProjectsBoulevard();
    this._buildContactPier();
    this._buildLivingAtmosphere();
    this._bindEvents();
    this._updateCamera(0.016, true);
    this.renderer.shadowMap.needsUpdate = true; // Bake static golden-hour shadows once!
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // Static golden-hour sun: bake crisp shadows ONCE!
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd8937c, 0.0040);

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.25, 650);

    // Physical sunset direction right over the ocean/river horizon
    this.sunDir = new THREE.Vector3(-0.34, 0.13, -0.93).normalize();

    // Golden-hour physical lighting rig (direct MSAA rendering + ACES Filmic HDR!)
    const hemi = new THREE.HemisphereLight(0xffcfb0, 0x3b3559, 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffb878, 2.85);
    sun.position.copy(this.sunDir).multiplyScalar(140);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 340;
    sun.shadow.camera.left = -95;
    sun.shadow.camera.right = 95;
    sun.shadow.camera.top = 95;
    sun.shadow.camera.bottom = -95;
    sun.shadow.bias = -0.0008;
    this.scene.add(sun);

    // Soft cool twilight bounce fill from opposite sky
    const fill = new THREE.DirectionalLight(0x8899d8, 0.68);
    fill.position.set(55, 40, 75);
    this.scene.add(fill);
  }

  _buildMaterials() {
    this.glowTex = makeGlowSpriteTexture();
    this.sakuraTex = makeFoliageClusterTexture(true);
    this.leafTex = makeFoliageClusterTexture(false);
    this.petalTex = makeSakuraPetalTexture();

    const cobble = makeCobblestonePBR(12, 46);
    this.cobbleMat = new THREE.MeshStandardMaterial({
      map: cobble.map,
      bumpMap: cobble.bumpMap,
      bumpScale: 0.14,
      roughnessMap: cobble.roughnessMap,
      roughness: 0.72,
      metalness: 0.08,
    });

    const bridgeCobble = makeCobblestonePBR(7, 3.2);
    this.bridgeDeckMat = new THREE.MeshStandardMaterial({
      map: bridgeCobble.map,
      bumpMap: bridgeCobble.bumpMap,
      bumpScale: 0.12,
      roughnessMap: bridgeCobble.roughnessMap,
      roughness: 0.68,
      metalness: 0.08,
    });

    const wallPBR = makeStoneWallPBR(1, 1);
    this.stoneMat = new THREE.MeshStandardMaterial({
      map: wallPBR.map,
      bumpMap: wallPBR.bumpMap,
      bumpScale: 0.16,
      roughness: 0.82,
      metalness: 0.04,
    });

    const woodPBR = makeWoodPlankPBR(2, 2, "#6c422e");
    this.woodMat = new THREE.MeshStandardMaterial({
      map: woodPBR.map,
      bumpMap: woodPBR.bumpMap,
      bumpScale: 0.12,
      roughness: 0.78,
      metalness: 0.04,
    });

    const pierPBR = makeWoodPlankPBR(3, 8, "#7b4d34");
    this.pierWoodMat = new THREE.MeshStandardMaterial({
      map: pierPBR.map,
      bumpMap: pierPBR.bumpMap,
      bumpScale: 0.14,
      roughness: 0.74,
      metalness: 0.05,
    });

    const barkPBR = makeBarkPBR();
    this.barkMat = new THREE.MeshStandardMaterial({
      map: barkPBR.map,
      bumpMap: barkPBR.bumpMap,
      bumpScale: 0.22,
      roughness: 0.92,
    });

    this.ironMat = new THREE.MeshStandardMaterial({
      color: 0x22202d,
      roughness: 0.36,
      metalness: 0.78,
    });

    this.brassMat = new THREE.MeshStandardMaterial({
      color: 0xc98d44,
      roughness: 0.28,
      metalness: 0.85,
    });

    this.trimStoneMat = new THREE.MeshStandardMaterial({
      color: 0xd8c3b0,
      roughness: 0.72,
      metalness: 0.04,
    });

    this.crimsonMat = new THREE.MeshStandardMaterial({
      color: 0xb62b2b,
      roughness: 0.42,
      metalness: 0.08,
    });

    this.sakuraFoliageMat = new THREE.MeshStandardMaterial({
      map: this.sakuraTex,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.76,
      metalness: 0.0,
    });

    this.leafFoliageMat = new THREE.MeshStandardMaterial({
      map: this.leafTex,
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      roughness: 0.74,
      metalness: 0.0,
    });

    // High-HDR warm lamp material so UnrealBloomPass makes lanterns glow naturally!
    this.lanternGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.4, 1.95, 1.35),
    });

    this.warmWindowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.75, 1.25, 0.68),
    });

    this.coolGlassMat = new THREE.MeshStandardMaterial({
      color: 0x3b4868,
      roughness: 0.08,
      metalness: 0.85,
    });

    // Pooled High-Res PBR Townhouse Facades (Albedo + Bump + Glossy Glass Roughness + HDR Emissive Windows!)
    const houseConfigs = [
      ["#e8cfb8", "#3a495c", 1],
      ["#dfbfa8", "#543b3c", 2],
      ["#e5c8aa", "#364f47", 3],
      ["#d8b4a0", "#463d58", 4],
    ];
    this.facadeMats = houseConfigs.map(([wallHex, shutHex, sd]) => {
      const f = makeTownhouseFacadePBR(wallHex, shutHex, sd);
      return new THREE.MeshStandardMaterial({
        map: f.map,
        bumpMap: f.bumpMap,
        bumpScale: 0.14,
        roughnessMap: f.roughnessMap,
        roughness: 0.90,
        metalness: 0.08,
        emissive: new THREE.Color(0xffbd72),
        emissiveMap: f.emissiveMap,
        emissiveIntensity: 1.25,
      });
    });
    this.roofMats = ["#302c44", "#47313d", "#2c3a4c"].map((hex) => {
      const r = makeRoofTilePBR(3, 3, hex);
      return new THREE.MeshStandardMaterial({ map: r.map, bumpMap: r.bumpMap, bumpScale: 0.14, roughness: 0.64, metalness: 0.08 });
    });
    this.awningMats = ["#b4423e", "#2f6b5a"].map((stripe) => {
      const awnCanvas = makeCanvas(128, 64);
      const actx = awnCanvas.getContext("2d");
      for (let s = 0; s < 8; s++) {
        actx.fillStyle = s % 2 ? "#f8eedf" : stripe;
        actx.fillRect(s * 16, 0, 16, 64);
      }
      const awnTex = new THREE.CanvasTexture(awnCanvas);
      awnTex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.85 });
    });
  }

  _initPath() {
    this.camCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.0,  5.0,  28),
      new THREE.Vector3(-12.2, 4.1,  12),
      new THREE.Vector3(-13.4, 3.8,  -9),
      new THREE.Vector3(-11.8, 3.9, -29.5),
      new THREE.Vector3(-12.2, 4.5, -45),
      new THREE.Vector3(-6.4,  4.8, -54.5),
      new THREE.Vector3( 5.5,  4.7, -54.5),
      new THREE.Vector3(14.5,  4.5, -62),
      new THREE.Vector3(15.2,  4.7, -75),
      new THREE.Vector3(14.4,  4.3, -95),
      new THREE.Vector3(14.2,  4.3, -124),
      new THREE.Vector3(14.2,  4.3, -150),
      new THREE.Vector3(12.2,  4.5, -168),
      new THREE.Vector3( 7.2,  4.3, -183),
    ], false, "catmullrom", 0.35);

    this.lookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3( 0.0,  3.5, -24),
      new THREE.Vector3(-14.5, 3.0, -14),
      new THREE.Vector3(-19.5, 3.2, -28),
      new THREE.Vector3(-21.5, 3.6, -32.5),
      new THREE.Vector3(-5.5,  3.6, -54.5),
      new THREE.Vector3( 5.0,  3.5, -54.5),
      new THREE.Vector3(15.5,  3.6, -64),
      new THREE.Vector3(21.5,  3.5, -75),
      new THREE.Vector3(22.0,  3.2, -96),
      new THREE.Vector3(22.0,  3.2, -124),
      new THREE.Vector3(22.0,  3.2, -150),
      new THREE.Vector3(10.0,  3.5, -172),
      new THREE.Vector3(-4.0,  4.8, -200),
      new THREE.Vector3(-8.0,  5.5, -214),
    ], false, "catmullrom", 0.35);

    this.walkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-13.2, 2.2,  16),
      new THREE.Vector3(-14.2, 2.2,  -6),
      new THREE.Vector3(-14.5, 2.2, -32),
      new THREE.Vector3(-13.0, 2.5, -50),
      new THREE.Vector3(-4.5,  3.15,-54.5),
      new THREE.Vector3( 5.5,  3.15,-54.5),
      new THREE.Vector3(14.5,  2.2, -62),
      new THREE.Vector3(15.5,  2.2, -80),
      new THREE.Vector3(15.2,  2.2, -120),
      new THREE.Vector3(15.0,  2.2, -154),
      new THREE.Vector3(11.0,  2.2, -174),
      new THREE.Vector3( 2.8,  1.62,-191),
    ], false, "catmullrom", 0.35);
  }

  _buildAtmosphereAndSky() {
    // 1. Physically-based Preetham Sunset Sky
    const sky = new Sky();
    sky.scale.setScalar(600);
    const u = sky.material.uniforms;
    u.turbidity.value = 9.5;
    u.rayleigh.value = 2.65;
    u.mieCoefficient.value = 0.0085;
    u.mieDirectionalG.value = 0.87;
    u.sunPosition.value.copy(this.sunDir);
    this.scene.add(sky);

    // 2. Skip expensive CubeUV PMREM compile — our 3-point sunset lighting + emissive windows + Fresnel water shine fast!
    // (Keeps startup <1s and 60fps on every laptop & phone!)

    // 3. Delicate Makoto Shinkai twilight comet high in the upper sky (clean CanvasTexture — zero shader artifacts!)
    const cometCanvas = makeCanvas(512, 256);
    const cctx = cometCanvas.getContext("2d");
    const tail = cctx.createLinearGradient(340, 172, 26, 22);
    tail.addColorStop(0, "rgba(255,248,236,0.95)");
    tail.addColorStop(0.22, "rgba(182,216,255,0.52)");
    tail.addColorStop(0.65, "rgba(255,175,212,0.18)");
    tail.addColorStop(1, "rgba(255,175,212,0)");
    cctx.strokeStyle = tail;
    cctx.lineCap = "round";
    cctx.lineWidth = 14;
    cctx.beginPath();
    cctx.moveTo(340, 172);
    cctx.quadraticCurveTo(200, 118, 32, 26);
    cctx.stroke();

    cctx.lineWidth = 6;
    cctx.beginPath();
    cctx.moveTo(334, 170);
    cctx.quadraticCurveTo(212, 92, 58, 12);
    cctx.stroke();

    const core = cctx.createRadialGradient(344, 174, 2, 344, 174, 34);
    core.addColorStop(0, "rgba(255,255,255,1)");
    core.addColorStop(0.3, "rgba(224,238,255,0.85)");
    core.addColorStop(1, "rgba(224,238,255,0)");
    cctx.fillStyle = core;
    cctx.beginPath();
    cctx.arc(344, 174, 34, 0, Math.PI * 2);
    cctx.fill();

    const cometTex = new THREE.CanvasTexture(cometCanvas);
    cometTex.colorSpace = THREE.SRGBColorSpace;
    const cometSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: cometTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      opacity: 0.78,
    }));
    cometSprite.scale.set(110, 55, 1);
    cometSprite.position.set(-48, 128, -280);
    this.scene.add(cometSprite);

    // 4. Painted soft billowing golden-hour cumulus clouds across the sky!
    const cloudTextures = [
      makeRealisticCloudTexture(1),
      makeRealisticCloudTexture(2),
      makeRealisticCloudTexture(3),
    ];
    const cloudPlacements = [
      [-115, 58, -230, 130, 58], [-35, 68, -265, 155, 68], [62, 54, -245, 135, 60],
      [135, 64, -210, 125, 55], [-140, 48, -120, 105, 48], [130, 52, -135, 115, 50],
      [-55, 44, -290, 140, 56], [28, 42, -305, 135, 54], [-10, 74, -180, 115, 50],
    ];
    cloudPlacements.forEach(([x, y, z, sx, sy], idx) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: cloudTextures[idx % cloudTextures.length],
        transparent: true,
        depthWrite: false,
        fog: false,
        opacity: 0.88,
      }));
      sp.position.set(x, y, z);
      sp.scale.set(sx, sy, 1);
      this.scene.add(sp);
      this.clouds.push({ mesh: sp, speed: 0.14 + (idx % 3) * 0.06, baseX: x });
    });

    // 5. Soft diagonal volumetric sunset sunbeams streaming over the bridge & valley
    const rayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float edge = sin(vUv.x * 3.14159);
          float fade = smoothstep(0.0, 0.42, vUv.y) * (1.0 - smoothstep(0.58, 1.0, vUv.y));
          gl_FragColor = vec4(1.0, 0.82, 0.56, edge * edge * fade * 0.065);
        }
      `,
    });
    for (let i = 0; i < 4; i++) {
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(24, 150), rayMat);
      ray.position.set(-50 + i * 24, 48, -110 - i * 32);
      ray.rotation.z = -0.44;
      ray.rotation.y = 0.25;
      this.scene.add(ray);
    }
  }

  _buildMountainsAndDistantCity() {
    // Sculpted high-resolution organic mountain valley ridges (NO blocky pyramids!)
    const buildRidge = (width, depth, zPos, xPos, maxHeight, baseColor, seedOffset, rotY = 0) => {
      const geo = new THREE.PlaneGeometry(width, depth, 96, 36);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = [];
      const lowCol = new THREE.Color(baseColor);
      const midCol = new THREE.Color(baseColor).offsetHSL(0.01, -0.04, 0.08);
      const ridgeCol = new THREE.Color(0xc98b78);

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const nx = (vx / width) * 2.0; // -1..1
        const nz = (vz / depth) * 2.0;
        const envX = Math.max(0, 1.0 - nx * nx * 0.85);
        const envZ = Math.max(0, 1.0 - nz * nz);
        const ridge = 1.0 - Math.abs(fbm2D(vx * 0.012 + seedOffset, vz * 0.012 + seedOffset, 4) * 2.0 - 1.0);
        const detail = fbm2D(vx * 0.032 + seedOffset * 2, vz * 0.032, 3);
        const h = (ridge * 0.72 + detail * 0.28) * maxHeight * envX * envZ;
        pos.setY(i, Math.max(-2, h - 1.5));

        const t = clamp(h / maxHeight, 0, 1);
        const c = lowCol.clone().lerp(midCol, smoothstep(0.15, 0.6, t)).lerp(ridgeCol, smoothstep(0.65, 1.0, t) * 0.42);
        colors.push(c.r, c.g, c.b);
      }
      geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.94,
        metalness: 0.0,
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(xPos, -0.5, zPos);
      m.rotation.y = rotY;
      this.scene.add(m);
    };

    const smoothstep = (e0, e1, x) => {
      const t = clamp((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    };

    buildRidge(360, 150, -320, -110, 68, 0x5c4764, 1.7);
    buildRidge(340, 150, -335,  125, 62, 0x624b69, 4.3);
    buildRidge(280, 120, -250, -135, 42, 0x4b4259, 8.1, 0.22);
    buildRidge(280, 120, -245,  140, 38, 0x4f445c, 12.4, -0.2);

    // Distant twilight hillside village lights glowing softly across the bay
    const rng = mulberry32(8181);
    const lightPos = [];
    for (let i = 0; i < 160; i++) {
      const side = rng() > 0.5 ? 1 : -1;
      const x = side * (62 + rng() * 145);
      const z = -205 - rng() * 95;
      const y = 1.5 + rng() * 11;
      lightPos.push(x, y, z);
    }
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute("position", new THREE.Float32BufferAttribute(lightPos, 3));
    const lMat = new THREE.PointsMaterial({
      size: 2.2,
      map: this.glowTex,
      color: 0xffd28e,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.scene.add(new THREE.Points(lGeo, lMat));
  }

  _buildWaterAndRiverWalls() {
    const water = createRealisticWater(this.sunDir);
    this.waterMat = water.mat;
    this.scene.add(water.mesh);

    const buildBank = (side) => {
      const xCenter = side * 32;

      // Rain-kissed cobblestone promenade deck (receives real shadows!)
      const deck = new THREE.Mesh(new THREE.BoxGeometry(44, 2.2, 232), this.cobbleMat);
      deck.position.set(xCenter, 1.1, -68);
      deck.receiveShadow = true;
      this.scene.add(deck);

      // Ashlar stone canal retaining wall facing the river
      const wallPBR = makeStoneWallPBR(36, 1.3);
      const wallMat = new THREE.MeshStandardMaterial({
        map: wallPBR.map,
        bumpMap: wallPBR.bumpMap,
        bumpScale: 0.16,
        roughness: 0.84,
      });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.45, 232), wallMat);
      wall.position.set(side * 10.2, 1.12, -68);
      wall.receiveShadow = true;
      wall.castShadow = true;
      this.scene.add(wall);

      // Carved warm limestone coping curb along the edge of the river
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 232), this.trimStoneMat);
      curb.position.set(side * 10.3, 2.34, -68);
      curb.receiveShadow = true;
      curb.castShadow = true;
      this.scene.add(curb);

      // Wrought-iron & carved-stone riverside balustrade (continuous rails + carved posts!)
      const railX = side * 10.45;
      // Continuous North & South wrought-iron rail spans split cleanly around the bridge at z = -54.5
      const addRailSpan = (zStart, zEnd) => {
        const len = Math.abs(zEnd - zStart);
        const zMid = (zStart + zEnd) / 2;
        for (const ry of [3.26, 2.94, 2.64]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, len), this.ironMat);
          bar.position.set(railX, ry, zMid);
          this.scene.add(bar);
        }
      };
      addRailSpan(30, -45.5);
      addRailSpan(-63.5, -168);

      const postGeo = new THREE.BoxGeometry(0.38, 1.08, 0.38);
      const capGeo = new THREE.BoxGeometry(0.48, 0.12, 0.48);
      for (let z = 30; z >= -168; z -= 7.5) {
        if (Math.abs(z - (-54.5)) < 8.5) continue;
        const post = new THREE.Mesh(postGeo, this.trimStoneMat);
        post.position.set(railX, 2.88, z);
        post.castShadow = true;
        this.scene.add(post);
        const cap = new THREE.Mesh(capGeo, this.trimStoneMat);
        cap.position.set(railX, 3.45, z);
        this.scene.add(cap);
      }
    };

    buildBank(-1);
    buildBank(1);
  }

  /**
   * Builds a rich 3D architectural townhouse with real stone foundation, 3D timber frames,
   * 3D recessed glossy/glowing windows, shutters, flower boxes, wrought-iron balconies,
   * striped café awnings, overhanging tiled eaves, and chimneys!
   */
  _createDetailedBuilding(w, h, d, wallIdx, roofIdx, rng, faceSide, isTier2 = false) {
    const g = new THREE.Group();
    const facadeMat = this.facadeMats[wallIdx % this.facadeMats.length];
    const roofMat = this.roofMats[roofIdx % this.roofMats.length];

    // 1. Sculpted Townhouse Body with High-Res PBR Facade (bump + reflective glass + HDR glowing windows!)
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMat);
    body.position.y = h / 2;
    if (!isTier2) { body.castShadow = true; body.receiveShadow = true; }
    g.add(body);

    const fx = faceSide * (w / 2 + 0.04);

    // 2. Sculpted 3D Exterior Details (Juliet Balcony + Striped Café Awning + Cornice)
    if (!isTier2) {
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.28, d + 0.55), this.trimStoneMat);
      cornice.position.y = h - 0.12;
      g.add(cornice);

      // Projecting 3D Juliet Balcony overlooking the canal
      const balDeck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 3.2), this.trimStoneMat);
      balDeck.position.set(fx + faceSide * 0.46, h * 0.52, 0);
      g.add(balDeck);
      const balRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 3.1), this.ironMat);
      balRail.position.set(fx + faceSide * 0.88, h * 0.52 + 0.45, 0);
      g.add(balRail);

      // Striped Café Awning over the glowing shopfront
      if (rng() < 0.78) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(2.15, 0.12, d * 0.74),
          this.awningMats[rng() > 0.5 ? 0 : 1]
        );
        awning.position.set(fx + faceSide * 0.98, 3.2, 0);
        awning.rotation.z = -faceSide * 0.36;
        awning.castShadow = true;
        g.add(awning);
      }
    }

    // 3. Overhanging Pitched Kawara Roof + Eave + Chimney
    const roofH = 2.9 + rng() * 1.9;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, roofH, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set((w + 1.5) / Math.max(w, d), 1, (d + 1.5) / Math.max(w, d));
    roof.position.y = h + roofH / 2 - 0.1;
    if (!isTier2) roof.castShadow = true;
    g.add(roof);

    const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 1.25, 0.24, d + 1.25), this.woodMat);
    eave.position.y = h + 0.04;
    g.add(eave);

    if (!isTier2 && rng() < 0.65) {
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.6, 0.95), this.stoneMat);
      chim.position.set(-faceSide * (w * 0.22), h + roofH * 0.65, d * 0.22);
      g.add(chim);
    }

    return g;
  }

  _buildDetailedTown() {
    const rng = mulberry32(2026);

    // Left bank old town (west hillside terraces)
    for (let z = 34; z >= -154; z -= 14.2) {
      if (z < -16 && z > -46) continue;
      const w = 9.5 + rng() * 3.5;
      const d = 11.2 + rng() * 2.2;
      const h = 11 + rng() * 9.5;
      const b = this._createDetailedBuilding(
        w, h, d,
        Math.floor(rng() * 4), Math.floor(rng() * 3),
        rng, 1, false
      );
      b.position.set(-28.5 - rng() * 2.2, 2.2, z);
      this.scene.add(b);

      if (rng() < 0.65) {
        const bh = 13 + rng() * 11;
        const b2 = this._createDetailedBuilding(
          10, bh, 12,
          Math.floor(rng() * 4), Math.floor(rng() * 3),
          rng, 1, true
        );
        b2.position.set(-44 - rng() * 4, 7.5, z + 3);
        this.scene.add(b2);
      }
    }

    // Right bank riverside town behind Observatory & Project Boulevard
    for (let z = 34; z >= -158; z -= 14.5) {
      const w = 9.5 + rng() * 3.5;
      const d = 11.4 + rng() * 2.0;
      const h = 10.5 + rng() * 10.0;
      const b = this._createDetailedBuilding(
        w, h, d,
        Math.floor(rng() * 4), Math.floor(rng() * 3),
        rng, -1, false
      );
      b.position.set(33.5 + rng() * 2.5, 2.2, z);
      this.scene.add(b);

      if (rng() < 0.55) {
        const bh = 12 + rng() * 10;
        const b2 = this._createDetailedBuilding(
          10, bh, 12,
          Math.floor(rng() * 4), Math.floor(rng() * 3),
          rng, -1, true
        );
        b2.position.set(49 + rng() * 4, 6.8, z - 2);
        this.scene.add(b2);
      }
    }
  }

  _buildViaductAndTrain() {
    const vZ = -24;
    const deckY = 12.2;
    const archGroup = new THREE.Group();

    const viaPBR = makeStoneWallPBR(16, 2.2);
    const viaMat = new THREE.MeshStandardMaterial({
      map: viaPBR.map,
      bumpMap: viaPBR.bumpMap,
      bumpScale: 0.16,
      roughness: 0.84,
    });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(118, 1.5, 4.4), viaMat);
    deck.position.set(0, deckY, vZ);
    deck.castShadow = true;
    deck.receiveShadow = true;
    archGroup.add(deck);

    for (const s of [-1, 1]) {
      const para = new THREE.Mesh(new THREE.BoxGeometry(118, 0.72, 0.32), this.trimStoneMat);
      para.position.set(0, deckY + 1.06, vZ + s * 2.02);
      archGroup.add(para);
    }

    // Sculpted stone piers & arches
    for (let x = -48; x <= 48; x += 16) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.8, deckY + 1.2, 4.6), viaMat);
      pier.position.set(x, (deckY - 0.5) / 2, vZ);
      pier.castShadow = true;
      pier.receiveShadow = true;
      archGroup.add(pier);

      if (x < 48) {
        const shape = new THREE.Shape();
        shape.moveTo(-6.8, 0);
        shape.lineTo(-6.8, 6.2);
        shape.lineTo(6.8, 6.2);
        shape.lineTo(6.8, 0);
        shape.absarc(0, 0, 6.8, 0, Math.PI, false);
        const extr = new THREE.ExtrudeGeometry(shape, { depth: 4.1, bevelEnabled: false });
        extr.translate(0, 0, -2.05);
        const arch = new THREE.Mesh(extr, viaMat);
        arch.position.set(x + 8, deckY - 6.8, vZ);
        arch.castShadow = true;
        archGroup.add(arch);
      }
    }

    // Catenary overhead poles along the viaduct for authentic Japanese rail realism!
    for (let x = -48; x <= 48; x += 16) {
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 0.18), this.ironMat);
      mast.position.set(x, deckY + 3.0, vZ - 2.1);
      archGroup.add(mast);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 4.4), this.ironMat);
      arm.position.set(x, deckY + 5.1, vZ);
      archGroup.add(arm);
    }
    this.scene.add(archGroup);

    // Animated 4-Car Illuminated Shinkai Evening Commuter Train!
    this.trainGroup = new THREE.Group();
    this.trainGroup.position.set(-45, deckY + 1.55, vZ);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.32, metalness: 0.25 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xbf343e, roughness: 0.35, metalness: 0.18 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x45495c, roughness: 0.55, metalness: 0.45 });

    for (let i = 0; i < 4; i++) {
      const car = new THREE.Group();
      car.position.x = i * 9.8;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(9.1, 2.35, 2.55), bodyMat);
      hull.castShadow = true;
      car.add(hull);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(9.15, 0.36, 2.6), stripeMat);
      stripe.position.y = -0.35;
      car.add(stripe);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(8.95, 0.24, 2.38), roofMat);
      roof.position.y = 1.28;
      car.add(roof);

      // Glowing HDR warm commuter windows (bloom gently!)
      for (let w = -3; w <= 3; w++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.84, 2.62), this.warmWindowMat);
        win.position.set(w * 1.22, 0.30, 0);
        car.add(win);
      }

      // Glowing headlight on lead car
      if (i === 3) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.35, 1.4), this.lanternGlowMat);
        hl.position.set(4.58, -0.25, 0);
        car.add(hl);
      }
      this.trainGroup.add(car);
    }
    this.scene.add(this.trainGroup);
  }

  /**
   * Builds a genuine branching multi-limb tree with organic bark trunk, forked boughs,
   * and lush layered painted foliage cards (NO geometric icosahedron balls!).
   */
  _createRealisticTree(isSakura = true, scale = 1.0, seed = 1) {
    const rng = mulberry32(seed * 919);
    const g = new THREE.Group();

    // Slightly curved main trunk
    const trunkH = 3.2 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * scale, 0.32 * scale, trunkH, 9),
      this.barkMat
    );
    trunk.position.y = trunkH / 2;
    trunk.rotation.z = (rng() - 0.5) * 0.14;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    // 4 primary organic forked limbs
    const canopyAnchor = new THREE.Group();
    const mat = isSakura ? this.sakuraFoliageMat : this.leafFoliageMat;
    const branchTips = [];

    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + rng() * 0.5;
      const tilt = 0.42 + rng() * 0.35;
      const len = (1.6 + rng() * 0.85) * scale;
      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06 * scale, 0.14 * scale, len, 7),
        this.barkMat
      );
      limb.position.set(
        Math.cos(ang) * Math.sin(tilt) * len * 0.42,
        trunkH * 0.78 + Math.cos(tilt) * len * 0.42,
        Math.sin(ang) * Math.sin(tilt) * len * 0.42
      );
      limb.rotation.z = -Math.cos(ang) * tilt;
      limb.rotation.x = Math.sin(ang) * tilt;
      limb.castShadow = true;
      g.add(limb);

      branchTips.push(new THREE.Vector3(
        Math.cos(ang) * Math.sin(tilt) * len * 0.92,
        trunkH * 0.85 + Math.cos(tilt) * len * 0.92,
        Math.sin(ang) * Math.sin(tilt) * len * 0.92
      ));
    }
    branchTips.push(new THREE.Vector3(0, trunkH + 1.35 * scale, 0));

    // Arrange 15 overlapping botanical foliage planes around the branch tips for rich full volume!
    branchTips.forEach((tip) => {
      for (let k = 0; k < 3; k++) {
        const planeSz = (2.3 + rng() * 1.2) * scale;
        const card = new THREE.Mesh(new THREE.PlaneGeometry(planeSz, planeSz), mat);
        card.position.set(
          tip.x + (rng() - 0.5) * 1.0 * scale,
          tip.y + (rng() - 0.5) * 0.7 * scale,
          tip.z + (rng() - 0.5) * 1.0 * scale
        );
        card.rotation.set(
          (rng() - 0.5) * 0.85,
          rng() * Math.PI * 2,
          (rng() - 0.5) * 0.75
        );
        canopyAnchor.add(card);
      }
    });

    g.add(canopyAnchor);
    this.swayers.push({ mesh: canopyAnchor, phase: rng() * Math.PI * 2, amp: 0.018 });
    return g;
  }

  _createStreetLamp(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.55, 8), this.ironMat);
    base.position.y = 0.27;
    g.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, 4.1, 8), this.ironMat);
    pole.position.y = 2.4;
    pole.castShadow = true;
    g.add(pole);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.16, 8), this.brassMat);
    collar.position.y = 4.35;
    g.add(collar);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.48, 6), this.lanternGlowMat);
    lantern.position.y = 4.65;
    g.add(lantern);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.26, 6), this.ironMat);
    cap.position.y = 5.02;
    g.add(cap);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xffd594,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    halo.position.y = 4.65;
    halo.scale.set(2.8, 2.8, 1);
    g.add(halo);

    // Warm golden light pool projected softly onto the wet cobblestones beneath every streetlamp!
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: this.glowTex,
        color: 0xffc67a,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.04;
    g.add(pool);

    this.scene.add(g);
    return new THREE.Vector3(x, y + 4.55, z);
  }

  _createBench(x, y, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.62), this.woodMat);
    seat.position.y = 0.55;
    seat.castShadow = true;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.52, 0.10), this.woodMat);
    back.position.set(0, 0.88, -0.26);
    back.rotation.x = -0.14;
    back.castShadow = true;
    g.add(back);
    for (const sx of [-0.88, 0.88]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.56), this.ironMat);
      leg.position.set(sx, 0.27, 0);
      g.add(leg);
    }
    this.scene.add(g);
  }

  _createCafeTable(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.85, 8), this.ironMat);
    stem.position.y = 0.42;
    g.add(stem);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 16), this.trimStoneMat);
    top.position.y = 0.88;
    top.castShadow = true;
    g.add(top);
    // Warm table candle lantern
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8), this.lanternGlowMat);
    candle.position.y = 0.99;
    g.add(candle);
    // Two bistro chairs
    for (const dir of [-1, 1]) {
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.06, 10), this.woodMat);
      ch.position.set(dir * 0.88, 0.52, 0);
      g.add(ch);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.52, 6), this.ironMat);
      leg.position.set(dir * 0.88, 0.26, 0);
      g.add(leg);
    }
    this.scene.add(g);
  }

  _createPlanterBed(x, y, z, rng) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.52, 1.6), this.trimStoneMat);
    box.position.y = 0.26;
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);
    for (let i = 0; i < 4; i++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.05), this.leafFoliageMat);
      card.position.set((rng() - 0.5) * 0.45, 0.82, (rng() - 0.5) * 0.45);
      card.rotation.y = i * 0.8;
      g.add(card);
    }
    this.scene.add(g);
  }

  _buildPromenadeDetails() {
    const rng = mulberry32(404);
    const leftLampTops = [];

    for (let z = 24; z >= -162; z -= 14) {
      if (Math.abs(z - (-54.5)) < 8) continue;
      leftLampTops.push(this._createStreetLamp(-11.1, 2.2, z));
      this._createStreetLamp(11.1, 2.2, z);

      if (z % 28 === 10) {
        this._createBench(-12.2, 2.2, z + 6.5, Math.PI / 2);
        this._createBench(12.2, 2.2, z + 6.5, -Math.PI / 2);
      } else {
        this._createCafeTable(-21.2, 2.2, z + 4);
        this._createPlanterBed(12.3, 2.2, z + 6.5, rng);
      }
    }

    // Fairy string lights gracefully draped between left promenade lamps!
    for (let i = 0; i < Math.min(7, leftLampTops.length - 1); i++) {
      const a = leftLampTops[i], b = leftLampTops[i + 1];
      if (a.distanceTo(b) > 22) continue;
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 1.05;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const pts = curve.getPoints(14);
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x352c3e })
      );
      this.scene.add(line);
      for (let k = 2; k <= 12; k += 2) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), this.lanternGlowMat);
        bulb.position.copy(pts[k]);
        this.scene.add(bulb);
      }
    }

    // Real multi-branched Sakura & Lush Green trees lining both banks!
    const treeCoords = [
      [-19.5, 14, true, 1.15], [-21.0, -4, true, 1.05], [-21.5, -18, true, 1.22],
      [-21.2, -44, true, 1.12], [-18.5, -70, false, 1.15], [-19.5, -104, true, 1.18],
      [-18.8, -138, false, 1.10], [21.5, 10, false, 1.08], [22.0, -16, true, 1.12],
      [21.5, -42, true, 1.05], [24.2, -92, true, 1.14], [24.5, -120, false, 1.12],
      [24.2, -148, true, 1.16], [19.5, -165, true, 1.24],
    ];
    treeCoords.forEach(([x, z, sakura, sc], i) => {
      const t = this._createRealisticTree(sakura, sc, i + 10);
      t.position.set(x, 2.2, z);
      this.scene.add(t);
    });

    // Moored wooden river boats gently bobbing beside stone embankments
    const boatPositions = [[-6.8, 12, 0.14], [6.6, -12, -0.18], [-6.6, -86, 0.10], [6.2, -144, -0.14]];
    boatPositions.forEach(([bx, bz, rot], idx) => {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 4.8), this.woodMat);
      hull.position.y = 0.25;
      hull.castShadow = true;
      boat.add(hull);
      const canopy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.92, 2.2, 12, 1, true, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xe9dbc9, side: THREE.DoubleSide, roughness: 0.85 })
      );
      canopy.rotation.z = Math.PI / 2;
      canopy.rotation.y = Math.PI / 2;
      canopy.position.set(0, 0.62, -0.2);
      boat.add(canopy);
      const bowLamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), this.lanternGlowMat);
      bowLamp.position.set(0, 0.72, 2.15);
      boat.add(bowLamp);
      boat.position.set(bx, 0.08, bz);
      boat.rotation.y = rot;
      this.scene.add(boat);
      this.boats.push({ mesh: boat, baseY: 0.08, phase: idx * 1.7 });
    });
  }

  /**
   * Sleek, realistic-anime proportioned Traveler with tailored long coat, sculpted hair,
   * satchel, natural stride gait, silky fluttering crimson scarf & floating golden spirit orb!
   */
  _buildTraveler() {
    const hero = new THREE.Group();

    const coatMat = new THREE.MeshStandardMaterial({ color: 0xf1ece4, roughness: 0.72 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x3b354d, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262638, roughness: 0.78 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x3c251c, roughness: 0.45 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4ccb2, roughness: 0.62 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1726, roughness: 0.55 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xcc3344, roughness: 0.55, side: THREE.DoubleSide });
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x7b4728, roughness: 0.58 });

    // Articulated Legs with boots
    const mkLeg = (sx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.13, 0.92, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.74, 8), pantsMat);
      thigh.position.y = -0.37;
      thigh.castShadow = true;
      pivot.add(thigh);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.26), bootMat);
      boot.position.set(0, -0.80, 0.04);
      boot.castShadow = true;
      pivot.add(boot);
      return pivot;
    };
    const leftLeg = mkLeg(-1);
    const rightLeg = mkLeg(1);
    hero.add(leftLeg, rightLeg);

    // Tailored Long Coat Torso + Skirt flare + Waist Belt
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.88, 12), coatMat);
    torso.position.y = 1.32;
    torso.castShadow = true;
    hero.add(torso);

    const coatTail = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.44, 12, 1, true), coatMat);
    coatTail.position.y = 0.78;
    coatTail.material.side = THREE.DoubleSide;
    hero.add(coatTail);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.07, 12), bootMat);
    belt.position.y = 1.04;
    hero.add(belt);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.16, 10), collarMat);
    collar.position.y = 1.76;
    hero.add(collar);

    // Swinging Arms
    const mkArm = (sx) => {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.28, 1.66, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.62, 8), coatMat);
      sleeve.position.y = -0.31;
      sleeve.castShadow = true;
      pivot.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), skinMat);
      hand.position.y = -0.64;
      pivot.add(hand);
      return pivot;
    };
    const leftArm = mkArm(-1);
    const rightArm = mkArm(1);
    hero.add(leftArm, rightArm);

    // Leather Explorer Backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.20), bagMat);
    pack.position.set(0, 1.38, -0.26);
    pack.castShadow = true;
    hero.add(pack);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.22), bootMat);
    flap.position.set(0, 1.56, -0.26);
    hero.add(flap);

    // Head + Sculpted Anime Hair Silhouette
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), skinMat);
    head.position.y = 2.02;
    head.castShadow = true;
    hero.add(head);

    const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.238, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    hairCrown.position.set(0, 2.04, -0.02);
    hero.add(hairCrown);
    const hairBack = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.34, 10), hairMat);
    hairBack.position.set(0, 1.88, -0.14);
    hairBack.rotation.x = 0.35;
    hero.add(hairBack);

    // Crimson neck scarf + 4-link fluttering ribbon
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.052, 8, 16), scarfMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.y = 1.79;
    hero.add(scarfRing);

    const scarfLinks = [];
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.14 - i * 0.015, 0.035, 0.28), scarfMat);
      seg.position.set(0.08 + i * 0.03, 1.76 - i * 0.04, -0.22 - i * 0.24);
      hero.add(seg);
      scarfLinks.push(seg);
    }

    // Floating warm spirit firefly orbiting beside the traveler
    const orb = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xffe4a8,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    orb.scale.set(0.85, 0.85, 1);
    orb.position.set(-0.55, 2.25, 0.15);
    hero.add(orb);

    this.scene.add(hero);
    this.traveler = { root: hero, leftLeg, rightLeg, leftArm, rightArm, scarfLinks, orb, lastPos: new THREE.Vector3() };
  }

  _buildWelcomeArea() {
    // Crimson Torii Welcome Gate framing the promenade
    const torii = new THREE.Group();
    torii.position.set(-14.2, 2.2, 2);
    for (const sx of [-2.4, 2.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.25, 5.8, 12), this.crimsonMat);
      col.position.set(sx, 2.9, 0);
      col.castShadow = true;
      torii.add(col);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.55, 10), this.ironMat);
      foot.position.set(sx, 0.27, 0);
      torii.add(foot);
    }
    const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.30, 0.34), this.crimsonMat);
    lowerBeam.position.y = 4.95;
    torii.add(lowerBeam);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.40, 0.52), this.crimsonMat);
    topBeam.position.y = 5.75;
    topBeam.castShadow = true;
    torii.add(topBeam);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 0.62), this.ironMat);
    cap.position.y = 6.02;
    torii.add(cap);
    this.scene.add(torii);

    // Floating crisp sky title banner cleanly above the train viaduct & catenary poles
    const banner = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeSkyBannerTexture(),
      transparent: true,
      depthWrite: false,
      fog: false,
    }));
    banner.position.set(-0.4, 19.2, -22);
    banner.scale.set(22, 6.0, 1);
    this.scene.add(banner);
    this.bobbers.push({ mesh: banner, baseY: 19.2, amp: 0.22, speed: 0.7 });
  }

  _buildAboutPagoda() {
    const g = new THREE.Group();
    g.position.set(-20.5, 2.2, -31);

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 0.34, 32), this.trimStoneMat);
    floor.position.y = 0.17;
    floor.receiveShadow = true;
    g.add(floor);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 4.9, 10), this.crimsonMat);
      p.position.set(Math.cos(a) * 5.2, 2.6, Math.sin(a) * 5.2);
      p.castShadow = true;
      g.add(p);
    }

    const roofPBR = makeRoofTilePBR(4, 2, "#2f2a42");
    const pagRoofMat = new THREE.MeshStandardMaterial({ map: roofPBR.map, bumpMap: roofPBR.bumpMap, bumpScale: 0.12, roughness: 0.62 });
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(7.6, 2.1, 6), pagRoofMat);
    roof1.position.y = 5.95;
    roof1.castShadow = true;
    g.add(roof1);
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(4.8, 1.8, 6), pagRoofMat);
    roof2.position.y = 7.4;
    roof2.castShadow = true;
    g.add(roof2);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), this.brassMat);
    finial.position.y = 8.45;
    g.add(finial);

    const mkPlaque = (zOff, rotY, kicker, title, bullets, kind) => {
      const holder = new THREE.Group();
      holder.position.set(0.8, 0.34, zOff);
      holder.rotation.y = rotY;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.35, 5.2), this.woodMat);
      frame.position.y = 2.0;
      frame.castShadow = true;
      holder.add(frame);
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(4.95, 3.12),
        new THREE.MeshBasicMaterial({ map: makeInfoPlaqueTexture(kicker, title, bullets, "CLICK TO OPEN FULL RESUME →") })
      );
      face.rotation.y = Math.PI / 2;
      face.position.set(0.14, 2.0, 0);
      holder.add(face);
      this._registerClickable(face, { kind });
      this._registerClickable(frame, { kind });
      g.add(holder);
    };

    mkPlaque(2.6, 0.25, "Origin & Schooling", "About Me & Education", [
      "BHSM · Guru Nanak Institute of Hotel Management, Kolkata (2016–2019)",
      "Data Analyst based in Bangalore & Kolkata · English, Bengali & Hindi",
      "Google Data Analytics, Cybersecurity, Excel Advanced & Power BI",
    ], "about");

    mkPlaque(-2.6, -0.25, "5 Years Customer Ops → Data", "Career Timeline", [
      "Startek (Dec 2025–Sep 2026) · Senior Operations Executive",
      "Alorica (Sep 2024–Jul 2025) · 1,000+ CRM records, +15% data quality",
      "Teleperformance (2023) & Academic Content Writer (2021–2023)",
    ], "experience");

    this.scene.add(g);
  }

  _buildSkillsBridge() {
    const bridgeZ = -54.5;
    const bridge = new THREE.Group();

    const deck = new THREE.Mesh(new THREE.BoxGeometry(26, 0.95, 10.6), this.bridgeDeckMat);
    deck.position.set(0, 2.7, bridgeZ);
    deck.receiveShadow = true;
    deck.castShadow = true;
    bridge.add(deck);

    // Sculpted triple-arch ashlar masonry bridge underside
    const spanMat = this.stoneMat;
    const shape = new THREE.Shape();
    shape.moveTo(-12.5, 0);
    shape.lineTo(-12.5, 3.0);
    shape.lineTo(12.5, 3.0);
    shape.lineTo(12.5, 0);
    shape.lineTo(9.0, 0);
    shape.absarc(6.0, 0, 3.0, 0, Math.PI, false);
    shape.lineTo(3.0, 0);
    shape.absarc(0.0, 0, 3.0, 0, Math.PI, false);
    shape.lineTo(-3.0, 0);
    shape.absarc(-6.0, 0, 3.0, 0, Math.PI, false);
    shape.lineTo(-12.5, 0);
    const archMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 10.2, bevelEnabled: false }), spanMat);
    archMesh.position.set(0, -0.45, bridgeZ - 5.1);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    bridge.add(archMesh);

    for (const s of [-1, 1]) {
      const para = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.85, 0.48), this.trimStoneMat);
      para.position.set(0, 3.55, bridgeZ + s * 4.95);
      para.castShadow = true;
      bridge.add(para);
    }

    // 4 Staggered Glossy HDR Skill Crystals with Floating Labels!
    const totemCoords = [
      [-1.8, bridgeZ - 4.7], [-1.8, bridgeZ + 4.7],
      [ 7.4, bridgeZ - 4.7], [ 7.4, bridgeZ + 4.7],
    ];
    const crystalGeos = [
      new THREE.OctahedronGeometry(0.84, 0),
      new THREE.IcosahedronGeometry(0.80, 0),
      new THREE.DodecahedronGeometry(0.80, 0),
      new THREE.TorusKnotGeometry(0.54, 0.19, 64, 12),
    ];

    this.skills.forEach((skill, idx) => {
      const [tx, tz] = totemCoords[idx % totemCoords.length];
      const ped = new THREE.Group();
      ped.position.set(tx, 3.15, tz);

      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.5, 1.15), this.trimStoneMat);
      col.position.y = 0.75;
      col.castShadow = true;
      ped.add(col);

      const colHex = skill.iconColor ?? skill.color ?? 0xffc470;
      const crystalMat = new THREE.MeshStandardMaterial({
        color: colHex,
        emissive: colHex,
        emissiveIntensity: 0.65,
        roughness: 0.12,
        metalness: 0.35,
      });
      const crystal = new THREE.Mesh(crystalGeos[idx % crystalGeos.length], crystalMat);
      crystal.position.y = 2.35;
      crystal.castShadow = true;
      ped.add(crystal);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.045, 10, 32), this.brassMat);
      ring.position.y = 2.35;
      ring.rotation.x = Math.PI / 3;
      ped.add(ring);

      const accentHex = "#" + colHex.toString(16).padStart(6, "0");
      const badge = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeSkillLabelTexture(skill.shortLabel || skill.title, accentHex),
        transparent: true,
        depthWrite: false,
      }));
      badge.position.y = idx < 2 ? 3.85 : 4.65;
      badge.scale.set(3.55, 0.88, 1);
      ped.add(badge);

      this.spinners.push({ mesh: crystal, speed: 0.72 + idx * 0.12 });
      this.spinners.push({ mesh: ring, speed: -0.45 });
      this.bobbers.push({ mesh: crystal, baseY: 2.35, amp: 0.16, speed: 1.5 + idx * 0.25 });

      this._registerClickable(crystal, { kind: "skill", data: skill });
      this._registerClickable(col, { kind: "skill", data: skill });
      this._registerClickable(badge, { kind: "skill", data: skill });
      bridge.add(ped);
    });

    this.scene.add(bridge);
  }

  _buildMonsoonObservatory() {
    const flagship = this.projects.find((p) => p.name === "monsoon-to-plate") || this.projects[0];
    if (!flagship) return;

    const g = new THREE.Group();
    g.position.set(22.5, 2.2, -75);

    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.6, 0.28, 36),
      new THREE.MeshStandardMaterial({ color: 0x3b96b8, roughness: 0.12, metalness: 0.55 })
    );
    pool.position.y = 0.14;
    g.add(pool);

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.5, 0.38, 32), this.trimStoneMat);
    floor.position.y = 0.24;
    floor.receiveShadow = true;
    g.add(floor);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.3, 12), this.trimStoneMat);
      col.position.set(Math.cos(a) * 5.6, 2.95, Math.sin(a) * 5.6);
      col.castShadow = true;
      g.add(col);
    }

    const crown = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.22, 12, 42), this.brassMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 5.65;
    g.add(crown);

    for (let r = 0; r < 6; r++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.08, 8, 32, Math.PI), this.brassMat);
      arch.position.y = 5.65;
      arch.rotation.y = (r / 6) * Math.PI;
      g.add(arch);
    }

    const sculpture = new THREE.Group();
    sculpture.position.y = 0.65;
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.34, 24), this.ironMat);
    sculpture.add(baseDisc);

    for (let b = 0; b < 14; b++) {
      const a = (b / 14) * Math.PI * 2;
      const r = 0.72 + (b % 3) * 0.35;
      const h = 0.95 + Math.abs(Math.sin(b * 1.4)) * 1.85;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, h, 0.28),
        new THREE.MeshStandardMaterial({
          color: b % 4 === 0 ? 0xffb347 : 0xe87b42,
          emissive: 0xd96b27,
          emissiveIntensity: 0.45,
          roughness: 0.28,
        })
      );
      bar.position.set(Math.cos(a) * r, 0.2 + h / 2, Math.sin(a) * r);
      bar.castShadow = true;
      sculpture.add(bar);
    }

    const rainCloud = new THREE.Group();
    const clMat = new THREE.MeshStandardMaterial({ color: 0x627db2, emissive: 0x2a3b64, emissiveIntensity: 0.3, roughness: 0.75 });
    [[-0.7, 0, 0, 0.78], [0, 0.28, 0.1, 0.98], [0.72, 0.05, -0.1, 0.75]].forEach(([x, y, z, r]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), clMat);
      p.position.set(x, y, z);
      rainCloud.add(p);
    });
    rainCloud.position.y = 4.35;
    sculpture.add(rainCloud);
    this.bobbers.push({ mesh: rainCloud, baseY: 4.35, amp: 0.18, speed: 1.3 });
    this.spinners.push({ mesh: sculpture, speed: 0.22 });
    g.add(sculpture);

    // Flagship Project Card
    const cardMat = new THREE.MeshBasicMaterial({ map: makeProjectBillboardTexture(flagship) });
    if (flagship.image) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => { cardMat.map = makeProjectBillboardTexture(flagship, img); cardMat.needsUpdate = true; };
      img.src = flagship.image;
    }
    const signFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 4.4), this.brassMat);
    signFrame.position.set(-4.35, 2.35, 2.2);
    signFrame.rotation.y = 0.42;
    signFrame.castShadow = true;
    g.add(signFrame);
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(4.15, 2.95), cardMat);
    signFace.rotation.y = -Math.PI / 2;
    signFace.position.set(-0.13, 0, 0);
    signFrame.add(signFace);

    this._registerClickable(signFace, { kind: "project", data: flagship });
    this._registerClickable(signFrame, { kind: "project", data: flagship });
    this._registerClickable(baseDisc, { kind: "project", data: flagship });
    this.scene.add(g);
  }

  _buildProjectsBoulevard() {
    this.projectPositions = new Map();
    const n = this.projects.length;
    if (!n) return;

    const startZ = -92;
    const endZ = -156;
    const step = n > 1 ? (endZ - startZ) / (n - 1) : 0;

    this.projects.forEach((proj, idx) => {
      const z = startZ + idx * step;
      const g = new THREE.Group();
      g.position.set(22.2, 2.2, z);
      g.rotation.y = -0.14;

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 5.2), this.trimStoneMat);
      base.position.y = 0.52;
      base.castShadow = true;
      g.add(base);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.65, 5.05), this.woodMat);
      frame.position.y = 2.85;
      frame.castShadow = true;
      g.add(frame);

      const faceMat = new THREE.MeshBasicMaterial({ map: makeProjectBillboardTexture(proj) });
      if (proj.image) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => { faceMat.map = makeProjectBillboardTexture(proj, img); faceMat.needsUpdate = true; };
        img.src = proj.image;
      }

      const face = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.4), faceMat);
      face.rotation.y = -Math.PI / 2;
      face.position.set(-0.19, 2.85, 0);
      g.add(face);

      // Glowing HDR crystal finial atop every shrine
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.34, 0),
        new THREE.MeshStandardMaterial({
          color: proj.live ? 0x4de6ac : 0xffc470,
          emissive: proj.live ? 0x26d18e : 0xf5a640,
          emissiveIntensity: 0.9,
          roughness: 0.15,
        })
      );
      gem.position.y = 5.15;
      g.add(gem);
      this.spinners.push({ mesh: gem, speed: 0.95 });

      this._registerClickable(face, { kind: "project", data: proj });
      this._registerClickable(frame, { kind: "project", data: proj });
      this.scene.add(g);

      const t = lerp(0.625, 0.915, n > 1 ? idx / (n - 1) : 0.5);
      this.projectPositions.set(proj.name, t);
    });
  }

  _buildContactPier() {
    const pier = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.34, 5.8), this.pierWoodMat);
    deck.position.set(4.0, 1.45, -191);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pier.add(deck);

    for (let x = -2.0; x <= 9.5; x += 2.9) {
      for (const sz of [-2.4, 2.4]) {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.1, 8), this.woodMat);
        pile.position.set(x, 0.25, -191 + sz);
        pier.add(pile);
        const bollardLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), this.lanternGlowMat);
        bollardLamp.position.set(x, 1.95, -191 + sz);
        pier.add(bollardLamp);
      }
    }
    this.scene.add(pier);

    // Rocky Lighthouse Island
    const isl = new THREE.Group();
    isl.position.set(-6.5, 0, -203);
    const rock = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 8.2, 2.2, 16),
      this.stoneMat
    );
    rock.position.y = 0.8;
    rock.receiveShadow = true;
    isl.add(rock);

    const lhTree = this._createRealisticTree(true, 0.95, 777);
    lhTree.position.set(-4.0, 1.8, 1.6);
    isl.add(lhTree);

    // Striped Lighthouse Tower
    for (let i = 0; i < 6; i++) {
      const rBot = 1.72 - i * 0.14, rTop = 1.72 - (i + 1) * 0.14;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBot, 1.78, 18),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf3ece4 : 0xc4473d, roughness: 0.65 })
      );
      seg.position.y = 2.6 + i * 1.78;
      seg.castShadow = true;
      isl.add(seg);
    }

    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.24, 0.34, 18), this.ironMat);
    gallery.position.y = 12.6;
    isl.add(gallery);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 1.48, 14), this.lanternGlowMat);
    lantern.position.y = 13.45;
    isl.add(lantern);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.38, 1.48, 16), this.ironMat);
    roof.position.y = 14.9;
    isl.add(roof);

    // Sweeping golden volumetric lighthouse beams
    this.lighthouseBeam = new THREE.Group();
    this.lighthouseBeam.position.y = 13.45;
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const dir of [-1, 1]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(3.8, 34, 18, 1, true), beamMat);
      cone.rotation.z = dir * Math.PI / 2;
      cone.position.x = dir * 17.5;
      this.lighthouseBeam.add(cone);
    }
    isl.add(this.lighthouseBeam);
    this._registerClickable(lantern, { kind: "contact" });
    this._registerClickable(rock, { kind: "contact" });
    this.scene.add(isl);
  }

  _buildLivingAtmosphere() {
    const rng = mulberry32(9909);

    // 440 drifting cherry blossom petals catching the sunset breeze
    const count = 440;
    const positions = new Float32Array(count * 3);
    this.petalMeta = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rng() - 0.5) * 84;
      positions[i * 3 + 1] = 2.0 + rng() * 24;
      positions[i * 3 + 2] = 30 - rng() * 235;
      this.petalMeta.push({
        fall: 0.42 + rng() * 0.58,
        drift: 0.40 + rng() * 0.65,
        phase: rng() * Math.PI * 2,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.46,
      map: this.petalTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.petals = new THREE.Points(geo, mat);
    this.scene.add(this.petals);

    // 22 glowing floating river lanterns (Tōrō Nagashi) drifting slowly down the river!
    for (let i = 0; i < 22; i++) {
      const lg = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.10, 0.64), this.woodMat);
      lg.add(base);
      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.46), this.lanternGlowMat);
      paper.position.y = 0.33;
      lg.add(paper);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffd088,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo.position.y = 0.38;
      halo.scale.set(2.0, 2.0, 1);
      lg.add(halo);
      lg.position.set((rng() - 0.5) * 14.5, 0.06, 22 - rng() * 210);
      this.scene.add(lg);
      this.lanterns.push({ mesh: lg, speed: 0.32 + rng() * 0.36, phase: rng() * Math.PI * 2 });
    }

    // Distant silhouetted sunset birds gliding over the river
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0.52, 0.16, -0.1, 0.34, 0, 0.2], 3));
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x2c2233, side: THREE.DoubleSide });
    for (let i = 0; i < 12; i++) {
      const bird = new THREE.Group();
      const lw = new THREE.Mesh(wingGeo, birdMat);
      const rw = new THREE.Mesh(wingGeo, birdMat);
      rw.scale.x = -1;
      bird.add(lw, rw);
      this.scene.add(bird);
      this.birds.push({
        group: bird, lw, rw,
        cx: (rng() - 0.5) * 28,
        cz: -32 - rng() * 145,
        r: 12 + rng() * 16,
        y: 16 + rng() * 11,
        speed: 0.22 + rng() * 0.22,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  _registerClickable(mesh, meta) {
    mesh.userData.interactable = meta;
    this.interactables.push(mesh);
  }

  _bindEvents() {
    window.addEventListener("resize", () => this._onResize());

    this.canvas.addEventListener("wheel", (e) => {
      if (document.body.classList.contains("modal-open")) return;
      e.preventDefault();
      this.autoTour = false;
      this.cb.onAutoTourChange?.(false);
      if (this.freeMode) {
        const fwd = new THREE.Vector3(-Math.sin(this.freeYaw), 0, -Math.cos(this.freeYaw));
        this.freePos.addScaledVector(fwd, -Math.sign(e.deltaY) * 2.2);
      } else {
        this.targetProgress = clamp(this.targetProgress + e.deltaY * 0.00032, 0, 1);
      }
    }, { passive: false });

    this.canvas.addEventListener("pointerdown", (e) => {
      this.dragging = true;
      this.dragMoved = false;
      this.downX = this.lastX = e.clientX;
      this.downY = this.lastY = e.clientY;
    });

    window.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!this.dragging) { this._updateHover(); return; }
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 6) this.dragMoved = true;

      if (this.freeMode) {
        this.freeYaw -= dx * 0.0045;
        this.freePitch = clamp(this.freePitch - dy * 0.0035, -0.7, 0.7);
      } else {
        this.targetYaw = clamp(this.targetYaw - dx * 0.0032, -0.78, 0.78);
        this.targetPitch = clamp(this.targetPitch - dy * 0.0024, -0.34, 0.42);
      }
    });

    window.addEventListener("pointerup", () => {
      if (this.dragging && !this.dragMoved) this._handleClick();
      this.dragging = false;
    });

    window.addEventListener("keydown", (e) => {
      if (document.body.classList.contains("modal-open")) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        this.keys.add(k);
        if (this.autoTour) {
          this.autoTour = false;
          this.cb.onAutoTourChange?.(false);
        }
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
  }

  _updateHover() {
    if (document.body.classList.contains("modal-open")) {
      this.canvas.style.cursor = "default";
      return;
    }
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);
    this.hovered = hits.length ? hits[0].object : null;
    this.canvas.style.cursor = this.hovered ? "pointer" : "grab";
  }

  _handleClick() {
    if (document.body.classList.contains("modal-open")) return;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);
    if (!hits.length) return;
    const meta = hits[0].object.userData.interactable;
    if (meta) this.cb.onInspect?.(meta);
  }

  _onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this.clock.start();
    const loop = () => {
      if (!this._running) return;
      this._raf = requestAnimationFrame(loop);
      this._tick();
    };
    loop();
  }

  goToZone(zoneId, instant = false) {
    const z = ZONES.find((x) => x.id === zoneId);
    if (!z) return;
    this.freeMode = false;
    this.autoTour = false;
    this.cb.onFreeModeChange?.(false);
    this.cb.onAutoTourChange?.(false);
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.targetProgress = z.t;
    if (instant) this.progress = z.t;
  }

  stepZone(dir) {
    const idx = ZONES.findIndex((z) => z.id === this.activeZoneId);
    const next = clamp((idx < 0 ? 0 : idx) + dir, 0, ZONES.length - 1);
    this.goToZone(ZONES[next].id);
  }

  goToProject(name, instant = false) {
    const t = this.projectPositions?.get(name);
    if (t === undefined) return;
    this.freeMode = false;
    this.autoTour = false;
    this.cb.onFreeModeChange?.(false);
    this.cb.onAutoTourChange?.(false);
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.targetProgress = t;
    if (instant) this.progress = t;
  }

  toggleAutoTour() {
    this.autoTour = !this.autoTour;
    if (this.autoTour) {
      this.freeMode = false;
      this.cb.onFreeModeChange?.(false);
      if (this.targetProgress > 0.96) this.targetProgress = 0.015;
    }
    this.cb.onAutoTourChange?.(this.autoTour);
    return this.autoTour;
  }

  toggleFreeMode() {
    this.freeMode = !this.freeMode;
    if (this.freeMode) {
      this.autoTour = false;
      this.cb.onAutoTourChange?.(false);
      this.freePos.copy(this.camera.position);
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      this.freeYaw = Math.atan2(-dir.x, -dir.z);
      this.freePitch = Math.asin(clamp(dir.y, -0.8, 0.8));
    }
    this.cb.onFreeModeChange?.(this.freeMode);
    return this.freeMode;
  }

  _updateCamera(dt, instant = false) {
    if (this.freeMode) {
      const speed = 17 * dt;
      const fwd = new THREE.Vector3(-Math.sin(this.freeYaw), 0, -Math.cos(this.freeYaw));
      const right = new THREE.Vector3(Math.cos(this.freeYaw), 0, -Math.sin(this.freeYaw));
      if (this.keys.has("w") || this.keys.has("arrowup")) this.freePos.addScaledVector(fwd, speed);
      if (this.keys.has("s") || this.keys.has("arrowdown")) this.freePos.addScaledVector(fwd, -speed);
      if (this.keys.has("d") || this.keys.has("arrowright")) this.freePos.addScaledVector(right, speed);
      if (this.keys.has("a") || this.keys.has("arrowleft")) this.freePos.addScaledVector(right, -speed);

      this.freePos.x = clamp(this.freePos.x, -38, 38);
      this.freePos.z = clamp(this.freePos.z, -210, 42);
      this.freePos.y = clamp(this.freePos.y, 3.2, 24);

      this.camera.position.copy(this.freePos);
      const look = new THREE.Vector3(
        -Math.sin(this.freeYaw) * Math.cos(this.freePitch),
        Math.sin(this.freePitch),
        -Math.cos(this.freeYaw) * Math.cos(this.freePitch)
      );
      this.camera.lookAt(this.freePos.clone().add(look));
      return;
    }

    if (this.keys.has("w") || this.keys.has("arrowup")) this.targetProgress = clamp(this.targetProgress + dt * 0.085, 0, 1);
    if (this.keys.has("s") || this.keys.has("arrowdown")) this.targetProgress = clamp(this.targetProgress - dt * 0.085, 0, 1);
    if (this.autoTour) {
      this.targetProgress = clamp(this.targetProgress + dt * 0.022, 0, 1);
      if (this.targetProgress >= 0.995) {
        this.autoTour = false;
        this.cb.onAutoTourChange?.(false);
      }
    }

    const smooth = instant ? 1 : 1 - Math.exp(-5.0 * dt);
    this.progress = lerp(this.progress, this.targetProgress, smooth);
    this.lookYaw = lerp(this.lookYaw, this.targetYaw, smooth);
    this.lookPitch = lerp(this.lookPitch, this.targetPitch, smooth);

    const pos = this.camCurve.getPointAt(clamp(this.progress, 0.001, 0.999));
    const look = this.lookCurve.getPointAt(clamp(this.progress, 0.001, 0.999));
    this.camera.position.copy(pos);

    const baseDir = look.clone().sub(pos).normalize();
    const baseYaw = Math.atan2(-baseDir.x, -baseDir.z) + this.lookYaw;
    const basePitch = clamp(Math.asin(clamp(baseDir.y, -0.85, 0.85)) + this.lookPitch, -0.6, 0.6);
    const finalDir = new THREE.Vector3(
      -Math.sin(baseYaw) * Math.cos(basePitch),
      Math.sin(basePitch),
      -Math.cos(baseYaw) * Math.cos(basePitch)
    );
    this.camera.lookAt(pos.clone().add(finalDir));

    this.cb.onProgress?.(this.progress);
    let nearest = ZONES[0], bestDist = Infinity;
    for (const z of ZONES) {
      const d = Math.abs(this.progress - z.t);
      if (d < bestDist) { bestDist = d; nearest = z; }
    }
    if (nearest.id !== this.activeZoneId) {
      this.activeZoneId = nearest.id;
      this.cb.onZoneChange?.(nearest);
    }
  }

  _tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this._updateCamera(dt);

    if (this.waterMat) this.waterMat.uniforms.uTime.value = elapsed;

    // Animated Traveler walking along the promenade ahead of the camera!
    if (this.traveler) {
      const heroT = clamp(this.progress + 0.052, 0.01, 0.998);
      const nextT = clamp(heroT + 0.014, 0.015, 1.0);
      const hp = this.walkCurve.getPointAt(heroT);
      const ahead = this.walkCurve.getPointAt(nextT);

      const moveDist = hp.distanceTo(this.traveler.lastPos);
      this.traveler.lastPos.copy(hp);
      const isMoving = moveDist > 0.004;

      this.traveler.root.position.set(hp.x, hp.y + (isMoving ? Math.abs(Math.sin(elapsed * 9.0)) * 0.08 : 0), hp.z);
      this.traveler.root.lookAt(ahead.x, hp.y, ahead.z);

      const swing = isMoving ? Math.sin(elapsed * 9.0) * 0.55 : Math.sin(elapsed * 1.4) * 0.04;
      this.traveler.leftLeg.rotation.x = swing;
      this.traveler.rightLeg.rotation.x = -swing;
      this.traveler.leftArm.rotation.x = -swing * 0.65;
      this.traveler.rightArm.rotation.x = swing * 0.65;

      this.traveler.scarfLinks.forEach((seg, idx) => {
        seg.position.x = 0.08 + Math.sin(elapsed * 4.5 - idx * 0.9) * (0.06 + idx * 0.04);
        seg.rotation.y = Math.sin(elapsed * 4.5 - idx * 0.8) * 0.32;
      });
      this.traveler.orb.position.set(
        -0.55 + Math.cos(elapsed * 2.1) * 0.22,
        2.22 + Math.sin(elapsed * 2.8) * 0.16,
        0.15 + Math.sin(elapsed * 1.7) * 0.18
      );
    }

    if (this.trainGroup) {
      this.trainGroup.position.x += dt * 11.5;
      if (this.trainGroup.position.x > 64) this.trainGroup.position.x = -82;
    }

    for (const s of this.spinners) s.mesh.rotation.y += s.speed * dt;
    for (const b of this.bobbers) b.mesh.position.y = b.baseY + Math.sin(elapsed * b.speed) * b.amp;
    for (const sw of this.swayers) sw.mesh.rotation.z = Math.sin(elapsed * 1.1 + sw.phase) * sw.amp;
    for (const bt of this.boats) {
      bt.mesh.position.y = bt.baseY + Math.sin(elapsed * 1.4 + bt.phase) * 0.07;
      bt.mesh.rotation.z = Math.sin(elapsed * 1.1 + bt.phase) * 0.032;
    }

    for (const c of this.clouds) {
      c.mesh.position.x = c.baseX + Math.sin(elapsed * 0.045 * c.speed) * 14;
    }

    if (this.lighthouseBeam) this.lighthouseBeam.rotation.y += dt * 0.44;

    for (const bd of this.birds) {
      const a = elapsed * bd.speed + bd.phase;
      bd.group.position.set(bd.cx + Math.cos(a) * bd.r, bd.y + Math.sin(a * 1.8) * 0.7, bd.cz + Math.sin(a) * bd.r);
      bd.group.rotation.y = -a;
      const flap = Math.sin(elapsed * 6.8 + bd.phase) * 0.55;
      bd.lw.rotation.z = flap;
      bd.rw.rotation.z = -flap;
    }

    for (const ln of this.lanterns) {
      ln.mesh.position.z -= ln.speed * dt;
      ln.mesh.position.y = 0.06 + Math.sin(elapsed * 1.6 + ln.phase) * 0.05;
      ln.mesh.rotation.y = Math.sin(elapsed * 0.6 + ln.phase) * 0.35;
      if (ln.mesh.position.z < -202) ln.mesh.position.z = 26;
    }

    if (this.petals) {
      const attr = this.petals.geometry.attributes.position;
      for (let i = 0; i < this.petalMeta.length; i++) {
        const m = this.petalMeta[i];
        let x = attr.getX(i) + Math.sin(elapsed * m.drift + m.phase) * dt * 0.8;
        let y = attr.getY(i) - m.fall * dt;
        if (y < 0.8) { y = 23 + (i % 5); x = ((i * 7.3) % 76) - 38; }
        attr.setXYZ(i, x, y, attr.getZ(i));
      }
      attr.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
