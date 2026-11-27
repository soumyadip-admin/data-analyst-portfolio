/**
 * Soumyadip Sarkar — Interactive 3D Anime World (Makoto Shinkai × Studio Ghibli)
 *
 * Features:
 * - Custom 4-band anime cel-shading (MeshToonMaterial) + hand-painted procedural
 *   textures (cobblestones, stone masonry, kawara roof tiles, half-timbered facades,
 *   weathered wood planks)
 * - Shinkai sunset-twilight sky shader with twinkling stars & diagonal comet streak,
 *   towering luminous cumulus clouds, layered misty mountain ranges, volumetric sun rays
 * - Animated 3D Anime Traveler with fluttering crimson scarf & orbiting golden spirit
 *   lantern gliding ahead of the camera along the scenic riverside trail
 * - Animated elevated anime commuter train gliding across a background viaduct
 * - Swirling sakura (cherry blossom) petals, floating river paper lanterns, fairy
 *   string lights, origami birds, swaying sakura & emerald trees, striped cafe awnings
 * - 6 handcrafted interactive chapters + dynamically generated 3D GitHub Project Shrines
 */
import * as THREE from "./vendor/three.module.min.js";
import { PROJECT_DETAILS } from "./resumeData.js";

/* ----------------------------------------------------------- utils */

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text || "").split(/\s+/);
  let line = "";
  let count = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      count++;
      if (count >= maxLines) {
        ctx.fillText(line.replace(/[.,;:\s]+$/, "") + "…", x, y);
        return;
      }
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y);
}

/* ----------------------------------------------------------- procedural anime textures */

function createToonGradientMap() {
  const colors = new Uint8Array([
    105, 96, 130, 255,   // cool twilight shadow band
    165, 148, 168, 255,  // mid-shadow rose-lavender
    225, 206, 204, 255,  // soft sunlit midtone
    255, 248, 238, 255,  // bright golden anime highlight
  ]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function createCobblestoneTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const rand = seededRandom(101);

  // Warm anime sunlit terracotta grout base
  ctx.fillStyle = "#8a5a58";
  ctx.fillRect(0, 0, 512, 512);

  const rows = 12;
  const rowH = 512 / rows;
  const shades = ["#d89b88", "#e2ad96", "#cf8d7e", "#e6b89e", "#c9857a"];

  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -28;
    while (x < 512) {
      const w = 44 + Math.floor(rand() * 34);
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      roundRect(ctx, x + 2, r * rowH + 2, w - 4, rowH - 4, 7);
      ctx.fill();

      // Subtle painted top-edge highlight
      ctx.fillStyle = "rgba(255, 242, 224, 0.22)";
      ctx.fillRect(x + 6, r * rowH + 4, w - 12, 4);
      x += w;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createMasonryTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const rand = seededRandom(202);

  ctx.fillStyle = "#7a6d8d";
  ctx.fillRect(0, 0, 512, 512);

  const rows = 10;
  const rowH = 512 / rows;
  const tones = ["#b9adc9", "#c7bad5", "#aa9dbd", "#cfc3dc", "#b2a5c3"];
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -42;
    while (x < 512) {
      const w = 72 + Math.floor(rand() * 44);
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      roundRect(ctx, x + 2, r * rowH + 2, w - 4, rowH - 4, 4);
      ctx.fill();
      ctx.fillStyle = "rgba(255,244,232,0.18)";
      ctx.fillRect(x + 5, r * rowH + 4, w - 10, 3);
      x += w;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createRoofTileTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#3f3b61";
  ctx.fillRect(0, 0, 256, 256);

  // Traditional scalloped kawara tile courses
  for (let y = 0; y < 256; y += 24) {
    for (let x = 0; x < 256; x += 28) {
      const ox = ((y / 24) % 2) * 14;
      ctx.fillStyle = (x + y) % 56 === 0 ? "#4e4976" : "#46416b";
      ctx.beginPath();
      ctx.arc(x + ox, y + 12, 14, 0, Math.PI, false);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 206, 176, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodPlankTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const rand = seededRandom(303);

  ctx.fillStyle = "#623d30";
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 28) {
    ctx.fillStyle = rand() > 0.5 ? "#8b5842" : "#7e4d3a";
    ctx.fillRect(0, y + 2, 256, 24);
    ctx.fillStyle = "rgba(255, 214, 176, 0.14)";
    ctx.fillRect(0, y + 3, 256, 3);
    // Nail dots
    ctx.fillStyle = "#41271e";
    ctx.fillRect(14, y + 12, 4, 4);
    ctx.fillRect(236, y + 12, 4, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAnimeFacadeTexture(baseColor, trimColor, seed) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const rand = seededRandom(seed);

  // Warm painted plaster wall with subtle vertical sunset wash
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, baseColor);
  g.addColorStop(1, trimColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Half-timber horizontal wooden beams & pilasters (classic Ghibli town aesthetic!)
  ctx.fillStyle = "rgba(72, 46, 56, 0.72)";
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 170, 512, 12);
  ctx.fillRect(0, 340, 512, 14);
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(498, 0, 14, 512);
  ctx.fillRect(250, 0, 10, 512);

  // Glowing framed anime windows with mullions, shutters & flower boxes!
  const rows = [46, 214, 384];
  const cols = [54, 152, 294, 392];
  rows.forEach((wy, rIdx) => {
    cols.forEach((wx) => {
      const lit = rand() > 0.34;
      // Wooden shutters
      ctx.fillStyle = "#5b486e";
      ctx.fillRect(wx - 14, wy, 12, 84);
      ctx.fillRect(wx + 66, wy, 12, 84);

      // Window frame
      ctx.fillStyle = "#483449";
      roundRect(ctx, wx - 4, wy - 4, 72, 92, 8);
      ctx.fill();

      // Glass interior (warm golden room glow OR sunset sky reflection)
      if (lit) {
        const wg = ctx.createLinearGradient(wx, wy, wx, wy + 84);
        wg.addColorStop(0, "#fff4c6");
        wg.addColorStop(1, "#ffbc6b");
        ctx.fillStyle = wg;
      } else {
        const dg = ctx.createLinearGradient(wx, wy, wx, wy + 84);
        dg.addColorStop(0, "#504d78");
        dg.addColorStop(1, "#8c6982");
        ctx.fillStyle = dg;
      }
      roundRect(ctx, wx, wy, 64, 84, 5);
      ctx.fill();

      // Mullion crossbars
      ctx.fillStyle = "#483449";
      ctx.fillRect(wx + 30, wy, 4, 84);
      ctx.fillRect(wx, wy + 40, 64, 4);

      // Flower box under upper windows
      if (rIdx < 2 && rand() > 0.35) {
        ctx.fillStyle = "#7a4a3c";
        ctx.fillRect(wx - 6, wy + 82, 76, 14);
        ctx.fillStyle = "#5f9362";
        ctx.fillRect(wx - 2, wy + 75, 68, 9);
        ctx.fillStyle = rand() > 0.5 ? "#ffb7ce" : "#ffd166";
        for (let fx = wx + 4; fx < wx + 62; fx += 14) {
          ctx.beginPath();
          ctx.arc(fx, wy + 77, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createAwningTexture(stripeA = "#d95b59", stripeB = "#fff2e4") {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(x, 0, 32, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ----------------------------------------------------------- Shinkai sky & anime water */

function createShinkaiSky(sunDir) {
  const geo = new THREE.SphereGeometry(560, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, -0.15, 1.0);

        // Signature Makoto Shinkai twilight-to-golden-hour palette
        vec3 colBelow   = vec3(0.92, 0.56, 0.50);
        vec3 colHorizon = vec3(1.00, 0.80, 0.54);
        vec3 colRose    = vec3(0.92, 0.49, 0.54);
        vec3 colViolet  = vec3(0.39, 0.28, 0.54);
        vec3 colIndigo  = vec3(0.09, 0.13, 0.34);

        vec3 sky = mix(colBelow, colHorizon, smoothstep(-0.08, 0.03, h));
        sky = mix(sky, colRose,   smoothstep(0.03, 0.19, h));
        sky = mix(sky, colViolet, smoothstep(0.19, 0.44, h));
        sky = mix(sky, colIndigo, smoothstep(0.44, 0.82, h));

        // Blazing anime sunset sun + painterly warm atmospheric halo
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += vec3(1.0, 0.64, 0.38) * pow(sunAmt, 4.0) * 0.50;
        sky += vec3(1.0, 0.88, 0.66) * pow(sunAmt, 32.0) * 0.85;
        float disc = smoothstep(0.9980, 0.9993, sunAmt);
        sky = mix(sky, vec3(1.0, 0.99, 0.92), disc);

        // Signature "Your Name" luminous diagonal comet streak high across twilight sky
        vec3 cometCenter = normalize(vec3(-0.18, 0.38, -0.90));
        float distHead = length(dir - cometCenter);
        float headGlow = exp(-distHead * 55.0) * 1.45 + exp(-distHead * 14.0) * 0.42;

        // Soft curved stardust tail streaming upward-left from comet head (strictly guarded against negative width!)
        vec2 rel = vec2(dir.x - cometCenter.x, dir.y - cometCenter.y);
        vec2 tailDir = normalize(vec2(-0.78, 0.62));
        float along = dot(rel, tailDir);
        float alongPos = max(along, 0.0);
        float perp = abs(rel.x * (-tailDir.y) + rel.y * tailDir.x);
        float tailMask = smoothstep(-0.01, 0.035, along) * (1.0 - smoothstep(0.08, 0.36, along));
        float tailWidth = 0.010 + alongPos * 0.055;
        float tailGlow = exp(-min(perp / tailWidth, 20.0)) * tailMask * 0.62;
        float splitTail = exp(-min(abs(perp - 0.018 * alongPos * 6.0) / (tailWidth * 0.45), 20.0)) * tailMask * 0.34;

        sky += vec3(0.86, 0.94, 1.0) * headGlow;
        sky += mix(vec3(1.0, 0.78, 0.88), vec3(0.68, 0.88, 1.0), clamp(along * 3.0, 0.0, 1.0)) * (tailGlow + splitTail);

        // Twinkling early-evening anime starfield
        if (h > 0.24) {
          vec2 starUv = floor(dir.xz / (dir.y + 0.25) * 165.0);
          float s = hash(starUv);
          if (s > 0.993) {
            float tw = 0.5 + 0.5 * sin(uTime * 2.6 + s * 280.0);
            float fade = smoothstep(0.24, 0.58, h) * (1.0 - pow(sunAmt, 2.0));
            sky += vec3(1.0, 0.96, 0.90) * fade * tw * 0.85;
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), material: mat };
}

function createAnimeWater(lengthZ, centerZ, sunDir) {
  const geo = new THREE.PlaneGeometry(560, lengthZ, 84, 130);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
      uFogColor: { value: new THREE.Color(0xe29788) },
      uFogDensity: { value: 0.0040 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec3 pos = position;
        float w1 = sin(pos.x * 0.18 + uTime * 1.3) * 0.075;
        float w2 = cos(pos.z * 0.14 - uTime * 1.0) * 0.065;
        float w3 = sin((pos.x + pos.z) * 0.30 + uTime * 1.7) * 0.035;
        pos.y += w1 + w2 + w3;
        vWave = w1 + w2 + w3;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vWave;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float nx = cos(vWorldPos.x * 0.45 + uTime * 1.45) * 0.085
                 + sin(vWorldPos.z * 0.72 - uTime * 1.9) * 0.055;
        float nz = sin(vWorldPos.z * 0.38 - uTime * 1.2) * 0.085
                 + cos((vWorldPos.x - vWorldPos.z) * 0.6 + uTime * 1.6) * 0.045;
        vec3 normal = normalize(vec3(nx, 1.0, nz));

        // Crisp stylized anime water color: rich cobalt-turquoise + rose-gold Fresnel
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.5);
        vec3 deepCol    = vec3(0.16, 0.36, 0.56);
        vec3 shallowCol = vec3(0.24, 0.56, 0.72);
        vec3 skyReflect = vec3(0.98, 0.66, 0.58);

        vec3 col = mix(deepCol, shallowCol, clamp(vWave * 3.4 + 0.5, 0.0, 1.0));
        col = mix(col, skyReflect, clamp(fresnel * 0.84 + 0.12, 0.0, 0.92));

        // Stylized sparkling anime water glints (crisp Shinkai sun-sparkle bands!)
        vec3 reflDir = reflect(-normalize(uSunDir), normal);
        float spec = max(dot(viewDir, reflDir), 0.0);
        float broadGlow = pow(spec, 16.0);
        float sparkleStep = smoothstep(0.986, 0.995, spec);
        col += vec3(1.0, 0.78, 0.50) * broadGlow * 0.55;
        col += vec3(1.0, 0.98, 0.88) * sparkleStep * 1.35;

        // Subtle anime shoreline white-gold foam ribbon along both riverbanks
        float shoreW = 1.0 - smoothstep(0.0, 1.45, abs(vWorldPos.x - (-6.0)));
        float shoreE = 1.0 - smoothstep(0.0, 1.45, abs(vWorldPos.x - 12.5));
        float waveEdge = 0.65 + 0.35 * sin(vWorldPos.z * 0.8 + uTime * 2.2);
        float shore = max(
          shoreW * step(-96.0, vWorldPos.z) * step(vWorldPos.z, 28.0),
          shoreE * step(-320.0, vWorldPos.z) * step(vWorldPos.z, -76.0)
        ) * waveEdge;
        col = mix(col, vec3(1.0, 0.93, 0.86), shore * 0.42);

        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, centerZ);
  return { mesh, material: mat };
}

/* ----------------------------------------------------------- crisp 3D signage */

function createSkyCrestTexture(topText, subText) {
  const c = document.createElement("canvas");
  c.width = 1400;
  c.height = 400;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);

  // Soft sunlit halo behind emblem
  const grad = ctx.createRadialGradient(700, 195, 25, 700, 195, 560);
  grad.addColorStop(0, "rgba(255, 224, 190, 0.28)");
  grad.addColorStop(1, "rgba(255, 224, 190, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Small sakura diamond ornament
  ctx.fillStyle = "#ffd18c";
  ctx.font = "700 28px 'Segoe UI', system-ui, sans-serif";
  ctx.shadowColor = "rgba(38, 18, 48, 0.65)";
  ctx.shadowBlur = 16;
  ctx.fillText("✦   W E L C O M E   T O   M Y   W O R L D   ✦", 700, 82);

  ctx.font = "900 92px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#fffaf2";
  ctx.shadowColor = "rgba(38, 18, 48, 0.72)";
  ctx.shadowBlur = 26;
  ctx.fillText(topText, 700, 188);

  // Warm gold divider line
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 212, 138, 0.92)";
  roundRect(ctx, 510, 254, 380, 4, 2);
  ctx.fill();

  ctx.font = "600 34px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#fff1df";
  ctx.shadowColor = "rgba(38, 18, 48, 0.62)";
  ctx.shadowBlur = 14;
  ctx.fillText(subText, 700, 310);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFloatingBadgeTexture(label, accentHex = "#ffd394") {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = "rgba(22, 16, 40, 0.86)";
  roundRect(ctx, 18, 18, 476, 92, 46);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  roundRect(ctx, 18, 18, 476, 92, 46);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 38px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#fff8ef";
  ctx.fillText(label, 256, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShrinePlaqueTexture(kicker, title, lines, accent = "#ffc470") {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 640;
  const ctx = c.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, "#241b3a");
  bg.addColorStop(1, "#161128");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 640);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  roundRect(ctx, 20, 20, 920, 600, 24);
  ctx.stroke();

  ctx.fillStyle = accent;
  roundRect(ctx, 56, 56, 136, 8, 4);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.font = "800 26px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = accent;
  ctx.fillText(kicker.toUpperCase(), 56, 114);

  ctx.font = "800 50px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#fff8f0";
  wrapText(ctx, title, 56, 182, 848, 56, 2);

  let y = 304;
  ctx.font = "500 29px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#e7dae4";
  lines.forEach((ln) => {
    wrapText(ctx, "• " + ln, 56, y, 848, 38, 2);
    y += 78;
  });

  ctx.font = "800 25px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = accent;
  ctx.fillText("CLICK TO OPEN FULL STORY & RESUME →", 56, 582);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createProjectShrinePoster(project, index) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 700;
  const ctx = c.getContext("2d");

  const detail = PROJECT_DETAILS[project.name];
  const palettes = [
    ["#2b1f40", "#171128", "#ffc470"],
    ["#1e2942", "#11172a", "#7dd3fc"],
    ["#311e39", "#181024", "#f9a8d4"],
    ["#1b2e3a", "#101b24", "#6ee7b7"],
  ];
  const [cTop, cBot, accent] = project.featured || project.name === "monsoon-to-plate"
    ? ["#35213c", "#1a1126", "#fbbf24"]
    : palettes[index % palettes.length];

  function drawCard(img = null) {
    const bg = ctx.createLinearGradient(0, 0, 0, 700);
    bg.addColorStop(0, cTop);
    bg.addColorStop(1, cBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 700);

    // Top visual header (either real live screenshot or rich data metric hero graphic)
    if (img) {
      ctx.save();
      roundRect(ctx, 32, 32, 960, 295, 18);
      ctx.clip();
      const ir = img.width / img.height;
      const tr = 960 / 295;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (ir > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; }
      else { sh = img.width / tr; sy = (img.height - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, 32, 32, 960, 295);
      const fade = ctx.createLinearGradient(0, 200, 0, 328);
      fade.addColorStop(0, "rgba(23,17,40,0)");
      fade.addColorStop(1, "rgba(23,17,40,0.92)");
      ctx.fillStyle = fade;
      ctx.fillRect(32, 200, 960, 132);
      ctx.restore();
    } else {
      ctx.save();
      roundRect(ctx, 32, 32, 960, 255, 18);
      ctx.clip();
      const hdr = ctx.createLinearGradient(32, 32, 992, 287);
      hdr.addColorStop(0, "rgba(255, 196, 112, 0.20)");
      hdr.addColorStop(1, "rgba(125, 211, 252, 0.14)");
      ctx.fillStyle = hdr;
      ctx.fillRect(32, 32, 960, 255);

      // Decorative anime data pulse backdrop
      const rand = seededRandom(index * 113 + 7);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.28;
      for (let b = 0; b < 16; b++) {
        const bh = 32 + rand() * 145;
        roundRect(ctx, 52 + b * 58, 270 - bh, 34, bh, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let b = 0; b < 16; b++) {
        const px = 69 + b * 58;
        const py = 225 - (35 + rand() * 130);
        if (b === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Render verified key metrics tiles right across the upper hero if available!
      if (detail?.metrics?.length) {
        const count = Math.min(detail.metrics.length, 4);
        const cardW = (900 - (count - 1) * 16) / count;
        detail.metrics.slice(0, count).forEach((m, mi) => {
          const mx = 62 + mi * (cardW + 16);
          ctx.fillStyle = "rgba(18, 13, 34, 0.80)";
          roundRect(ctx, mx, 74, cardW, 118, 14);
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 224, 186, 0.34)";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.textAlign = "center";
          ctx.font = "900 34px 'Segoe UI', system-ui, sans-serif";
          ctx.fillStyle = accent;
          ctx.fillText(m.value, mx + cardW / 2, 132);
          ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
          ctx.fillStyle = "#dfd2df";
          ctx.fillText(m.label.toUpperCase(), mx + cardW / 2, 168);
        });
        ctx.textAlign = "left";
      }
      ctx.restore();
    }

    // Ornate anime outer frame border
    ctx.strokeStyle = project.featured || project.name === "monsoon-to-plate"
      ? "rgba(251, 191, 36, 0.78)"
      : "rgba(255, 214, 174, 0.38)";
    ctx.lineWidth = 6;
    roundRect(ctx, 16, 16, 992, 668, 24);
    ctx.stroke();

    // Pills row
    const yBase = img ? 382 : 344;
    let bx = 52;
    const drawPill = (label, bgCol, textCol) => {
      ctx.font = "800 21px 'Segoe UI', system-ui, sans-serif";
      const tw = ctx.measureText(label).width + 30;
      ctx.fillStyle = bgCol;
      roundRect(ctx, bx, yBase - 30, tw, 38, 19);
      ctx.fill();
      ctx.fillStyle = textCol;
      ctx.fillText(label, bx + 15, yBase - 4);
      bx += tw + 12;
    };

    if (project.name === "monsoon-to-plate" || project.featured) {
      drawPill("★ FLAGSHIP", "rgba(251,191,36,0.28)", "#fde68a");
    }
    if (project.live) drawPill("● LIVE APP", "rgba(52,211,153,0.28)", "#6ee7b7");
    const stackPreview = detail?.stack?.slice(0, 3) || (project.language ? [project.language] : []);
    stackPreview.forEach((st) => drawPill(st.toUpperCase(), "rgba(255,255,255,0.12)", "#fff3e6"));

    // Title
    ctx.font = "900 46px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#fff9f1";
    wrapText(ctx, project.title, 52, yBase + 54, 920, 52, 1);

    // Rich description / overview
    ctx.font = "500 27px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#e4d7e2";
    const summary = detail?.overview || project.blurb || "Open-source data analytics project on GitHub.";
    wrapText(ctx, summary, 52, yBase + 110, 920, 38, img ? 3 : 4);

    // Footer CTA
    ctx.font = "800 25px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = accent;
    ctx.fillText("CLICK FOR FULL CASE STUDY, FINDINGS & CODE →", 52, 646);
  }

  drawCard(null);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  if (project.image) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      drawCard(img);
      tex.needsUpdate = true;
    };
    img.src = project.image;
  }
  return tex;
}

/* ----------------------------------------------------------- anime 3D builders */

/**
 * Stylized 3D Anime Traveler Character walking/gliding ahead along the journey,
 * with a flowing multi-segment crimson scarf & orbiting golden Spirit Lantern!
 */
function buildAnimeTraveler(toonGrad) {
  const root = new THREE.Group();

  const coatMat = new THREE.MeshToonMaterial({ color: 0xfaf1e4, gradientMap: toonGrad });
  const pantsMat = new THREE.MeshToonMaterial({ color: 0x2a2948, gradientMap: toonGrad });
  const skinMat = new THREE.MeshToonMaterial({ color: 0xf7cbb2, gradientMap: toonGrad });
  const hairMat = new THREE.MeshToonMaterial({ color: 0x201d35, gradientMap: toonGrad });
  const scarfMat = new THREE.MeshToonMaterial({ color: 0xe6495c, gradientMap: toonGrad });
  const packMat = new THREE.MeshToonMaterial({ color: 0x8f553c, gradientMap: toonGrad });
  const bootMat = new THREE.MeshToonMaterial({ color: 0x452c28, gradientMap: toonGrad });

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // Legs (articulated for smooth anime walking stride)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 0.95, 0);
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.62, 6, 10);
  const lMesh = new THREE.Mesh(legGeo, pantsMat);
  lMesh.position.y = -0.38;
  lMesh.castShadow = true;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.36), bootMat);
  lBoot.position.set(0, -0.82, 0.06);
  leftLeg.add(lMesh, lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 0.95, 0);
  const rMesh = new THREE.Mesh(legGeo, pantsMat);
  rMesh.position.y = -0.38;
  rMesh.castShadow = true;
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.36), bootMat);
  rBoot.position.set(0, -0.82, 0.06);
  rightLeg.add(rMesh, rBoot);
  bodyRig.add(leftLeg, rightLeg);

  // Flowing explorer coat torso
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 1.05, 10), coatMat);
  coat.position.y = 1.42;
  coat.castShadow = true;
  bodyRig.add(coat);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.38, 1.78, 0);
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.52, 6, 8);
  const laMesh = new THREE.Mesh(armGeo, coatMat);
  laMesh.position.y = -0.28;
  laMesh.castShadow = true;
  leftArm.add(laMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.38, 1.78, 0);
  const raMesh = new THREE.Mesh(armGeo, coatMat);
  raMesh.position.y = -0.28;
  raMesh.castShadow = true;
  rightArm.add(raMesh);
  bodyRig.add(leftArm, rightArm);

  // Explorer leather backpack with bedroll
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.28), packMat);
  pack.position.set(0, 1.54, -0.32);
  pack.castShadow = true;
  const roll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.54, 10),
    new THREE.MeshToonMaterial({ color: 0xe6b56c, gradientMap: toonGrad })
  );
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 1.9, -0.32);
  bodyRig.add(pack, roll);

  // Head & expressive stylized anime hair silhouette
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), skinMat);
  head.position.y = 2.26;
  head.castShadow = true;
  bodyRig.add(head);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), hairMat);
  hairCap.scale.set(1.04, 0.96, 1.08);
  hairCap.position.set(0, 2.34, -0.04);
  bodyRig.add(hairCap);

  // Spiky swept anime bangs
  for (let i = -2; i <= 2; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 5), hairMat);
    tuft.position.set(i * 0.1, 2.48, -0.26);
    tuft.rotation.x = -0.65;
    tuft.rotation.z = i * 0.15;
    bodyRig.add(tuft);
  }

  // Crimson anime neck scarf + 4 articulated fluttering tail segments!
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 8, 16), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.94;
  bodyRig.add(collar);

  const scarfSegments = [];
  let parentSeg = bodyRig;
  for (let i = 0; i < 4; i++) {
    const segGroup = new THREE.Group();
    segGroup.position.set(i === 0 ? 0.14 : 0, i === 0 ? 1.92 : -0.06, i === 0 ? -0.22 : -0.30);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.20 - i * 0.025, 0.05, 0.34), scarfMat);
    ribbon.position.z = -0.15;
    ribbon.castShadow = true;
    segGroup.add(ribbon);
    parentSeg.add(segGroup);
    scarfSegments.push(segGroup);
    parentSeg = segGroup;
  }

  // Orbiting glowing Golden Spirit Companion Orb (Ghibli kodama / firefly vibe!)
  const spiritGroup = new THREE.Group();
  const spiritCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 1),
    new THREE.MeshBasicMaterial({ color: 0xfff6cf })
  );
  const spiritHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 12),
    new THREE.MeshBasicMaterial({
      color: 0xffc875,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  spiritGroup.add(spiritCore, spiritHalo);
  spiritGroup.position.set(0.95, 2.35, 0.25);
  root.add(spiritGroup);

  root.userData = { bodyRig, leftLeg, rightLeg, leftArm, rightArm, scarfSegments, spiritGroup };
  return root;
}

/**
 * Makoto Shinkai elevated 4-car anime commuter train with glowing golden windows!
 */
function buildAnimeTrain(toonGrad) {
  const train = new THREE.Group();
  const bodyMat = new THREE.MeshToonMaterial({ color: 0xf7eee3, gradientMap: toonGrad });
  const stripeMat = new THREE.MeshToonMaterial({ color: 0xd94f5c, gradientMap: toonGrad });
  const roofMat = new THREE.MeshToonMaterial({ color: 0x524c6b, gradientMap: toonGrad });
  const winGlow = new THREE.MeshBasicMaterial({ color: 0xffe49e });

  for (let car = 0; car < 4; car++) {
    const cg = new THREE.Group();
    cg.position.x = car * 10.6 - 16;

    const hull = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.7, 2.8), bodyMat);
    hull.position.y = 1.6;
    hull.castShadow = true;
    cg.add(hull);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.55, 2.86), stripeMat);
    stripe.position.y = 1.05;
    cg.add(stripe);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.35, 2.5), roofMat);
    roof.position.y = 3.05;
    cg.add(roof);

    // Warm glowing cabin windows along both sides
    for (let w = -3.4; w <= 3.4; w += 1.7) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 2.9), winGlow);
      win.position.set(w, 1.95, 0);
      cg.add(win);
    }

    // Soft glowing headlight on lead car
    if (car === 3) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), winGlow);
      hl.position.set(4.95, 1.25, 0);
      cg.add(hl);
    }
    train.add(cg);
  }
  return train;
}

/** Crimson anime Torii-inspired Waterfront Welcome Archway. */
function buildToriiGate(toonGrad) {
  const g = new THREE.Group();
  const vermilion = new THREE.MeshToonMaterial({ color: 0xd6454b, gradientMap: toonGrad });
  const darkCap = new THREE.MeshToonMaterial({ color: 0x2c243d, gradientMap: toonGrad });
  const goldTrim = new THREE.MeshBasicMaterial({ color: 0xffd584 });

  for (const sx of [-3.1, 3.1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 7.6, 10), vermilion);
    pillar.position.set(sx, 3.8, 0);
    pillar.castShadow = true;
    g.add(pillar);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.9, 10), darkCap);
    base.position.set(sx, 0.45, 0);
    g.add(base);
  }

  // Lower crossbeam (nuki)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.42, 0.44), vermilion);
  nuki.position.y = 6.0;
  g.add(nuki);

  // Upper curved lintel (kasagi) with flared dark cap
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.52, 0.72), vermilion);
  kasagi.position.y = 7.55;
  kasagi.castShadow = true;
  g.add(kasagi);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.28, 0.88), darkCap);
  cap.position.y = 7.92;
  g.add(cap);

  // Central golden nameplate tablet
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.15, 0.22), darkCap);
  tablet.position.y = 6.75;
  g.add(tablet);
  const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.26), goldTrim);
  goldFrame.position.y = 6.75;
  g.add(goldFrame);

  return g;
}

/** True recessed multi-arch stone bridge with painted masonry & glowing lanterns. */
function buildStoneArchBridge({
  spanLength,
  deckWidth,
  deckHeight,
  archCount,
  stoneMat,
  trimMat,
  pavingMat,
  lampGlowMat,
  darkIronMat,
  withLamps = true,
}) {
  const group = new THREE.Group();
  const halfLen = spanLength / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-halfLen, -1.2);
  shape.lineTo(halfLen, -1.2);
  shape.lineTo(halfLen, deckHeight);
  shape.lineTo(-halfLen, deckHeight);
  shape.closePath();

  const pierPad = 1.6;
  const usable = spanLength - pierPad * 2;
  const cellW = usable / archCount;
  const archR = Math.min(cellW * 0.39, deckHeight - 1.35);

  for (let i = 0; i < archCount; i++) {
    const cx = -usable / 2 + cellW * (i + 0.5);
    const springY = Math.max(0.2, deckHeight - 1.25 - archR);
    const hole = new THREE.Path();
    hole.moveTo(cx - archR, -1.1);
    hole.lineTo(cx - archR, springY);
    hole.absarc(cx, springY, archR, Math.PI, 0, true);
    hole.lineTo(cx + archR, -1.1);
    hole.closePath();
    shape.holes.push(hole);
  }

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: deckWidth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
    curveSegments: 20,
  });
  extrude.translate(0, 0, -deckWidth / 2);

  const body = new THREE.Mesh(extrude, stoneMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(spanLength + 0.4, 0.24, deckWidth + 0.45),
    pavingMat
  );
  road.position.y = deckHeight + 0.1;
  road.receiveShadow = true;
  road.castShadow = true;
  group.add(road);

  const parapetH = 0.96;
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(spanLength + 0.2, parapetH, 0.48),
      stoneMat
    );
    wall.position.set(0, deckHeight + parapetH / 2 + 0.18, side * (deckWidth / 2 - 0.1));
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(spanLength + 0.4, 0.16, 0.64),
      trimMat
    );
    cap.position.set(0, deckHeight + parapetH + 0.24, side * (deckWidth / 2 - 0.1));
    group.add(cap);

    if (withLamps) {
      for (let i = 0; i <= archCount; i++) {
        const px = -usable / 2 + cellW * i;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.95), stoneMat);
        pillar.position.set(px, deckHeight + 0.72, side * (deckWidth / 2 - 0.1));
        pillar.castShadow = true;
        group.add(pillar);

        const lamp = buildStreetLamp(darkIronMat, lampGlowMat, 3.0);
        lamp.position.set(px, deckHeight + 1.38, side * (deckWidth / 2 - 0.1));
        group.add(lamp);
      }
    }
  }
  return group;
}

function buildStreetLamp(ironMat, glowMat, height = 4.5) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.65, 8), ironMat);
  base.position.y = 0.32;
  base.castShadow = true;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, height, 8), ironMat);
  pole.position.y = height / 2 + 0.3;
  pole.castShadow = true;
  g.add(pole);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.12, 0.22, 8), ironMat);
  collar.position.y = height + 0.32;
  g.add(collar);

  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 1), glowMat);
  bulb.position.y = height + 0.62;
  g.add(bulb);

  // Soft warm additive lantern halo!
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 10, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffcf7d,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.position.y = height + 0.62;
  g.add(halo);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 8), ironMat);
  cap.position.y = height + 0.98;
  g.add(cap);

  return g;
}

/** Draped festive anime fairy string lights hanging between two lamp tops! */
function buildFairyString(pA, pB, bulbMat) {
  const g = new THREE.Group();
  const mid = pA.clone().lerp(pB, 0.5);
  mid.y -= 1.05;
  const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
  const pts = curve.getPoints(14);
  const wire = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x3b2f4d })
  );
  g.add(wire);

  const bulbGeo = new THREE.SphereGeometry(0.11, 6, 6);
  for (let i = 2; i < pts.length - 1; i += 2) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.copy(pts[i]);
    bulb.position.y -= 0.1;
    g.add(bulb);
  }
  return g;
}

function buildParkBench(woodMat, ironMat) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.72), woodMat);
  seat.position.y = 0.52;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.56, 0.1), woodMat);
  back.position.set(0, 0.88, -0.3);
  back.rotation.x = -0.14;
  back.castShadow = true;
  g.add(back);

  for (const sx of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.68), ironMat);
    leg.position.set(sx, 0.27, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  return g;
}

/** Lush cel-shaded Anime Sakura (Cherry Blossom) OR Emerald Ghibli Tree! */
function buildAnimeTree(trunkMat, foliageMats, scale = 1, rand = Math.random) {
  const g = new THREE.Group();
  const trunkH = 2.4 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.30 * scale, trunkH, 7),
    trunkMat
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.position.y = trunkH + 0.85 * scale;
  const clusters = [
    [0, 0.45, 0, 1.48],
    [0.85, -0.08, 0.5, 1.05],
    [-0.82, -0.05, 0.42, 1.02],
    [0.15, -0.12, -0.82, 1.06],
    [0.2, 1.18, 0.08, 0.96],
    [-0.55, 0.65, -0.45, 0.88],
  ];
  clusters.forEach(([x, y, z, r], idx) => {
    const m = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r * scale, 1),
      foliageMats[(idx + Math.floor(rand() * foliageMats.length)) % foliageMats.length]
    );
    m.position.set(x * scale, y * scale, z * scale);
    m.rotation.set(rand() * 2, rand() * 2, rand() * 2);
    m.castShadow = true;
    m.receiveShadow = true;
    crown.add(m);
  });
  g.add(crown);
  g.userData.crown = crown;
  g.userData.phase = rand() * Math.PI * 2;
  return g;
}

/** Detailed Ghibli/Anime half-timbered townhome with overhanging kawara roof & striped cafe awning! */
function buildAnimeTownhouse(w, h, d, facadeMat, roofMat, awningMat, trimMat, facingDir, rand) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), facadeMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Overhanging eaves cornice
  const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.36, d + 1.1), trimMat);
  eaves.position.y = h + 0.14;
  eaves.castShadow = true;
  g.add(eaves);

  // Swept pitched kawara tiled roof
  const roofH = 2.6 + rand() * 2.2;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.78, roofH, 4),
    roofMat
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.position.y = h + roofH / 2 + 0.28;
  roof.castShadow = true;
  g.add(roof);

  // Charming striped waterfront café awning on river-facing facade!
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, d * 0.78), awningMat);
  awning.position.set(facingDir * (w / 2 + 0.62), 3.1, 0);
  awning.rotation.z = -facingDir * 0.32;
  awning.castShadow = true;
  g.add(awning);

  // Little chimney pot
  if (rand() > 0.4) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 0.8), trimMat);
    ch.position.set((rand() - 0.5) * w * 0.4, h + roofH * 0.65, (rand() - 0.5) * d * 0.4);
    g.add(ch);
  }
  return g;
}

function buildLatticeTower(ironMat, glowMat) {
  const g = new THREE.Group();
  const tiers = [
    { y0: 0, y1: 12, r0: 8.5, r1: 5.2 },
    { y0: 12, y1: 25, r0: 5.0, r1: 2.7 },
    { y0: 25, y1: 42, r0: 2.5, r1: 0.7 },
  ];
  tiers.forEach(({ y0, y1, r0, r1 }) => {
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const p0 = new THREE.Vector3(Math.cos(ang) * r0, y0, Math.sin(ang) * r0);
      const p1 = new THREE.Vector3(Math.cos(ang) * r1, y1, Math.sin(ang) * r1);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, p0.distanceTo(p1), 6), ironMat);
      leg.position.copy(p0).lerp(p1, 0.5);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
      leg.castShadow = true;
      g.add(leg);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(r1 * 1.65, 0.9, r1 * 1.65), ironMat);
    deck.position.y = y1;
    g.add(deck);
    const rMid = (r0 + r1) * 0.5;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(rMid * 1.5, 0.45, rMid * 1.5), ironMat);
    mid.position.y = (y0 + y1) * 0.5;
    g.add(mid);
  });

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.55, 6.5, 8), ironMat);
  spire.position.y = 45.2;
  g.add(spire);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 12), glowMat);
  beacon.position.y = 43.2;
  g.add(beacon);
  return g;
}

function buildRiverBoat(woodMat, sailMat, glowMat) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 4.2), woodMat);
  hull.position.y = 0.2;
  hull.castShadow = true;
  g.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.5, 4), woodMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(1.05, 1, 0.35);
  bow.position.set(0, 0.25, 2.65);
  g.add(bow);

  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 1.9, 10, 1, true, 0, Math.PI),
    sailMat
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 0.72, -0.35);
  g.add(canopy);

  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), glowMat);
  lantern.position.set(0, 0.96, 1.65);
  g.add(lantern);
  return g;
}

function buildFloatingPaperLantern(glowMat) {
  const g = new THREE.Group();
  const raft = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.08, 0.75),
    new THREE.MeshBasicMaterial({ color: 0x5d392b })
  );
  raft.position.y = 0.05;
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.46), glowMat);
  paper.position.y = 0.36;
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 8, 8),
    new THREE.MeshBasicMaterial({
      color: 0xffb866,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.position.y = 0.36;
  g.add(raft, paper, halo);
  return g;
}

function buildOrigamiBird(mat) {
  const g = new THREE.Group();
  const wingGeo = new THREE.ConeGeometry(0.42, 1.25, 3);
  wingGeo.rotateZ(Math.PI / 2);
  wingGeo.translate(0.62, 0, 0);
  const left = new THREE.Mesh(wingGeo, mat);
  const right = new THREE.Mesh(wingGeo, mat);
  right.scale.x = -1;
  g.add(left, right);
  g.userData.leftWing = left;
  g.userData.rightWing = right;
  return g;
}

/* ----------------------------------------------------------- main World3D */

export class World3D {
  constructor(canvas, data, callbacks = {}) {
    this.canvas = canvas;
    this.projects = data.projects || [];
    this.skills = data.skills || [];
    this.cb = callbacks;

    this.clickables = [];
    this.animated = {
      trees: [],
      boats: [],
      lanterns: [],
      birds: [],
      totems: [],
      kioskGems: [],
      rainDrops: null,
      onionBars: [],
      lighthouseBeam: null,
      skySign: null,
      sakura: null,
      fireflies: null,
      cloudGroup: null,
      train: null,
    };

    this.progress = 0;
    this.targetProgress = 0;
    this.autoTour = false;
    this.freeMode = false;
    this.activeZoneId = "welcome";
    this.hoveredHit = null;

    this.pointer = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);
    this.dragging = false;
    this.dragMoved = false;
    this.dragStart = { x: 0, y: 0 };

    this.freeYaw = 0;
    this.freePitch = -0.05;
    this.keys = new Set();

    // Dynamic world length adapting cleanly to however many public repos Soumyadip has
    this.galleryStartZ = -152;
    this.kioskSpacing = 9.4;
    const count = Math.max(this.projects.length, 3);
    this.galleryEndZ = this.galleryStartZ - (count - 1) * this.kioskSpacing;
    this.pierStartZ = this.galleryEndZ - 14;
    this.lighthouseZ = this.pierStartZ - 38;

    this._initRenderer();
    this._initScene();
    this._buildWorld();
    this._buildCameraSpline();
    this._bindEvents();
    this._resize();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xe29788, 0.0040);

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.2, 700);
    this.raycaster = new THREE.Raycaster();

    this.sunDir = new THREE.Vector3(0.24, 0.125, -0.96).normalize();

    // 1. Makoto Shinkai Sky Dome with comet streak
    this.sky = createShinkaiSky(this.sunDir);
    this.scene.add(this.sky.mesh);

    // 2. Warm anime sunset lighting
    this.sunLight = new THREE.DirectionalLight(0xffcf99, 2.2);
    this.sunLight.position.set(70, 58, -150);
    this.sunLight.target.position.set(0, 2, -100);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 160;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0xffbfa8, 0x433569, 1.2);
    this.scene.add(this.hemiLight);

    const rimLight = new THREE.DirectionalLight(0x9fb2ff, 0.55);
    rimLight.position.set(-60, 40, 80);
    this.scene.add(rimLight);

    // 3. Cel-shading gradient + hand-painted procedural textures
    this.toonGrad = createToonGradientMap();
    const cobbleTex = createCobblestoneTexture();
    cobbleTex.repeat.set(6, 36);
    const cobbleBridgeTex = createCobblestoneTexture();
    cobbleBridgeTex.repeat.set(6, 3);
    const masonryTex = createMasonryTexture();
    masonryTex.repeat.set(8, 2);
    const roofTex = createRoofTileTexture();
    const woodTex = createWoodPlankTexture();

    this.mats = {
      stoneMasonry: new THREE.MeshToonMaterial({ map: masonryTex, color: 0xddd4ec, gradientMap: this.toonGrad }),
      stoneWarm:    new THREE.MeshToonMaterial({ color: 0xe3b19e, gradientMap: this.toonGrad }),
      terracotta:   new THREE.MeshToonMaterial({ color: 0xd66e64, gradientMap: this.toonGrad }),
      paving:       new THREE.MeshToonMaterial({ map: cobbleTex, color: 0xf4cfc0, gradientMap: this.toonGrad }),
      pavingBridge: new THREE.MeshToonMaterial({ map: cobbleBridgeTex, color: 0xf4cfc0, gradientMap: this.toonGrad }),
      roofTile:     new THREE.MeshToonMaterial({ map: roofTex, color: 0xc2b8e0, gradientMap: this.toonGrad }),
      facades: [
        new THREE.MeshToonMaterial({ map: createAnimeFacadeTexture("#f4d6be", "#e3b39c", 11), gradientMap: this.toonGrad }),
        new THREE.MeshToonMaterial({ map: createAnimeFacadeTexture("#ebb0a4", "#d68d88", 22), gradientMap: this.toonGrad }),
        new THREE.MeshToonMaterial({ map: createAnimeFacadeTexture("#f2c89c", "#dc9f7a", 33), gradientMap: this.toonGrad }),
      ],
      awnings: [
        new THREE.MeshToonMaterial({ map: createAwningTexture("#d95559", "#fff4e6"), gradientMap: this.toonGrad }),
        new THREE.MeshToonMaterial({ map: createAwningTexture("#4f7cac", "#fff4e6"), gradientMap: this.toonGrad }),
        new THREE.MeshToonMaterial({ map: createAwningTexture("#4c956c", "#fff4e6"), gradientMap: this.toonGrad }),
      ],
      wood:       new THREE.MeshToonMaterial({ color: 0x72493b, gradientMap: this.toonGrad }),
      pierWood:   new THREE.MeshToonMaterial({ map: woodTex, color: 0xe5c3ad, gradientMap: this.toonGrad }),
      darkIron:   new THREE.MeshStandardMaterial({ color: 0x352c47, roughness: 0.46, metalness: 0.45 }),
      towerIron:  new THREE.MeshStandardMaterial({ color: 0x674758, roughness: 0.52, metalness: 0.42 }),
      brass:      new THREE.MeshStandardMaterial({ color: 0xf0be6f, roughness: 0.32, metalness: 0.65 }),
      lampGlow:   new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
      fairyGlow:  new THREE.MeshBasicMaterial({ color: 0xffdf91 }),
      trunk:      new THREE.MeshToonMaterial({ color: 0x6b4b41, gradientMap: this.toonGrad }),
      sakuraFoliage: [
        new THREE.MeshToonMaterial({ color: 0xffb7cf, gradientMap: this.toonGrad }),
        new THREE.MeshToonMaterial({ color: 0xffd0df, gradientMap: this.toonGrad }),
        new THREE.MeshToonMaterial({ color: 0xf498ba, gradientMap: this.toonGrad }),
      ],
      greenFoliage: [
        new THREE.MeshToonMaterial({ color: 0x6ea06c, gradientMap: this.toonGrad }),
        new THREE.MeshToonMaterial({ color: 0x8bb66a, gradientMap: this.toonGrad }),
        new THREE.MeshToonMaterial({ color: 0x54866b, gradientMap: this.toonGrad }),
      ],
      sail:       new THREE.MeshToonMaterial({ color: 0xfaebd7, gradientMap: this.toonGrad, side: THREE.DoubleSide }),
      glass:      new THREE.MeshStandardMaterial({
        color: 0xffe4c4, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.25,
      }),
      cloud:      new THREE.MeshStandardMaterial({
        color: 0xfff0e4,
        emissive: 0xe89c8a,
        emissiveIntensity: 0.56,
        roughness: 0.9,
        flatShading: true,
      }),
      bird:       new THREE.MeshBasicMaterial({ color: 0xfff6eb, side: THREE.DoubleSide }),
      mountainNear: new THREE.MeshToonMaterial({ color: 0x875e7b, gradientMap: this.toonGrad }),
      mountainFar:  new THREE.MeshToonMaterial({ color: 0x6a5178, gradientMap: this.toonGrad }),
    };
  }

  _buildWorld() {
    const rand = seededRandom(77);
    const totalLen = Math.abs(this.lighthouseZ) + 300;
    const centerZ = (100 + (this.lighthouseZ - 160)) / 2;

    // 1. Sparkling Anime Sunset River
    this.water = createAnimeWater(totalLen, centerZ, this.sunDir);
    this.scene.add(this.water.mesh);

    // 2. Towering Sunlit Anime Cumulus Cloud Castles + Volumetric Sunset God-Rays
    this._buildAnimeCloudsAndRays(rand);

    // 3. Layered Misty Anime Mountain Ranges & Iconic Lattice Tower + Elevated Train Viaduct
    this._buildMountainsTrainAndTower(rand);

    // 4. West Bank Promenade (Zones 0 & 1) + Torii Gate + Sakura Grove + Fairy Lights + Townhouses
    this._buildWestPromenade(rand);

    // 5. Floating Arrival Sky Crest ("Welcome to My World · Soumyadip Sarkar")
    this._buildArrivalSkySign();

    // 6. Zone 1: Anime Sakura Pagoda Courtyard (About Me, Schooling & Career Timeline)
    this._buildAboutPagodaCourtyard();

    // 7. Zone 2: Grand Lantern Arch Bridge with Labeled 3D Anime Skill Crystals
    this._buildSkillBridge();

    // 8. Zone 3: East Bank Grand Plaza & Monsoon Sky Observatory Rotunda
    this._buildEastBankAndMonsoonShrine(rand);

    // 9. Zone 4: Fairy-Lit Waterfront Anime Project Boulevard (Auto-Generated from GitHub!)
    this._buildProjectBoulevard(rand);

    // 10. Zone 5: Lantern-Lit Timber Sunset Lighthouse Pier
    this._buildSunsetLighthousePier(rand);

    // 11. 3D Anime Traveler Character + Orbiting Spirit Lantern!
    this.traveler = buildAnimeTraveler(this.toonGrad);
    this.scene.add(this.traveler);

    // 12. Living Anime World: swirling sakura petals, golden fireflies, paper lanterns, riverboats, birds
    this._buildLivingAtmosphere(rand);
  }

  _buildAnimeCloudsAndRays(rand) {
    // Towering Shinkai cumulus cloud banks framing the sunset valley
    const cloudSpecs = [
      [-72, 46, -110, 2.2],
      [62,  42, -160, 2.6],
      [-45, 56, -240, 3.0],
      [98,  52, -290, 2.8],
      [-110, 60, -340, 3.4],
      [34,  40, -78,  1.6],
      [125, 58, -210, 2.7],
      [-10, 62, this.lighthouseZ - 95, 3.6],
    ];
    for (const [cx, cy, cz, sc] of cloudSpecs) {
      const g = new THREE.Group();
      // Towering stacked cumulus puffs (flat sunlit base + billowing summit!)
      const puffs = [
        [-4.0, -0.6, 0.2, 3.0],
        [-1.8, 0.2,  0.6, 3.8],
        [0.4,  2.2,  0.0, 4.3],
        [2.6,  0.6, -0.5, 3.6],
        [4.8, -0.5,  0.3, 2.8],
        [-0.8, 3.8,  0.2, 3.0],
      ];
      puffs.forEach(([px, py, pz, pr]) => {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(pr * sc, 1), this.mats.cloud);
        puff.scale.set(1.25, 0.78, 0.85);
        puff.position.set(px * sc, py * sc, pz * sc);
        g.add(puff);
      });
      g.position.set(cx, cy, cz);
      this.scene.add(g);
    }

    // Soft additive diagonal sunset god-rays slanting from the sun across the distant sky
    const rayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float edge = sin(vUv.x * 3.14159);
          float fade = smoothstep(0.0, 0.45, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
          gl_FragColor = vec4(1.0, 0.84, 0.58, edge * edge * fade * 0.11);
        }
      `,
    });
    for (let i = 0; i < 4; i++) {
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(24, 150), rayMat);
      ray.position.set(35 + i * 24, 48, -195 - i * 28);
      ray.rotation.z = -0.42;
      ray.rotation.y = -0.2;
      this.scene.add(ray);
    }
  }

  _buildMountainsTrainAndTower(rand) {
    // Layered anime mountain valley silhouettes framing left & right horizons
    const nearMountains = [
      [-118, -70, 56, 32],
      [-142, -165, 78, 44],
      [-128, this.lighthouseZ - 35, 86, 42],
      [135, -95, 68, 38],
      [152, -210, 84, 48],
      [132, this.lighthouseZ - 55, 92, 40],
    ];
    for (const [mx, mz, mr, mh] of nearMountains) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), this.mats.mountainNear);
      m.position.set(mx, mh * 0.42 - 2.0, mz);
      m.rotation.y = rand() * Math.PI;
      this.scene.add(m);
    }

    const farPeaks = [
      [-185, -240, 120, 68],
      [195, -260, 130, 74],
      [-70, this.lighthouseZ - 140, 115, 52],
    ];
    for (const [mx, mz, mr, mh] of farPeaks) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), this.mats.mountainFar);
      m.position.set(mx, mh * 0.4 - 2.0, mz);
      this.scene.add(m);
    }

    // Iconic Lattice Landmark Tower glowing against the right sunset horizon
    const tower = buildLatticeTower(this.mats.towerIron, this.mats.lampGlow);
    tower.position.set(25, 1.8, -50);
    tower.scale.setScalar(1.06);
    tower.rotation.y = 0.28;
    this.scene.add(tower);

    // High Background Stone Railway Viaduct + Animated Glowing Shinkai Anime Train!
    const trainViaduct = buildStoneArchBridge({
      spanLength: 130,
      deckWidth: 4.4,
      deckHeight: 13.5,
      archCount: 8,
      stoneMat: this.mats.stoneMasonry,
      trimMat: this.mats.stoneWarm,
      pavingMat: this.mats.stoneWarm,
      lampGlowMat: this.mats.lampGlow,
      darkIronMat: this.mats.darkIron,
      withLamps: false,
    });
    trainViaduct.position.set(4, 0, -68);
    this.scene.add(trainViaduct);

    const train = buildAnimeTrain(this.toonGrad);
    train.position.set(-45, 13.7, -68);
    this.scene.add(train);
    this.animated.train = train;

    // Right-bank village island behind the foreground bridge
    const eastIsle = new THREE.Mesh(new THREE.BoxGeometry(58, 3.2, 64), this.mats.stoneWarm);
    eastIsle.position.set(45, 0.4, -38);
    eastIsle.receiveShadow = true;
    this.scene.add(eastIsle);

    for (let i = 0; i < 6; i++) {
      const bw = 7 + rand() * 3.5;
      const bh = 7.5 + rand() * 7;
      const bd = 7 + rand() * 3.5;
      const b = buildAnimeTownhouse(
        bw, bh, bd,
        this.mats.facades[i % 3],
        this.mats.roofTile,
        this.mats.awnings[i % 3],
        this.mats.stoneWarm,
        -1,
        rand
      );
      b.position.set(35 + (i % 2) * 11, 2.0, -16 - i * 8.4);
      this.scene.add(b);
    }
  }

  _buildWestPromenade(rand) {
    const quayLen = 124;
    const quayCenterZ = -36;
    const quay = new THREE.Mesh(new THREE.BoxGeometry(40, 3.4, quayLen), this.mats.stoneMasonry);
    quay.position.set(-26, 0.7, quayCenterZ);
    quay.receiveShadow = true;
    this.scene.add(quay);

    // Textured hand-painted cobblestone promenade
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, quayLen - 1), this.mats.paving);
    walkway.position.set(-16.2, 2.42, quayCenterZ);
    walkway.receiveShadow = true;
    this.scene.add(walkway);

    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, quayLen), this.mats.stoneWarm);
    curb.position.set(-6.45, 2.52, quayCenterZ);
    curb.castShadow = true;
    curb.receiveShadow = true;
    this.scene.add(curb);

    // Foreground Iconic Stone Arch Bridge at z = -22
    const arrivalBridge = buildStoneArchBridge({
      spanLength: 34,
      deckWidth: 5.4,
      deckHeight: 7.4,
      archCount: 3,
      stoneMat: this.mats.stoneMasonry,
      trimMat: this.mats.stoneWarm,
      pavingMat: this.mats.pavingBridge,
      lampGlowMat: this.mats.lampGlow,
      darkIronMat: this.mats.darkIron,
      withLamps: true,
    });
    arrivalBridge.position.set(8, 0, -22);
    this.scene.add(arrivalBridge);

    // Side arched promenade gallery arcade behind West walkway
    const sideViaduct = buildStoneArchBridge({
      spanLength: 48,
      deckWidth: 4.0,
      deckHeight: 6.4,
      archCount: 5,
      stoneMat: this.mats.stoneMasonry,
      trimMat: this.mats.stoneWarm,
      pavingMat: this.mats.stoneWarm,
      lampGlowMat: this.mats.lampGlow,
      darkIronMat: this.mats.darkIron,
      withLamps: false,
    });
    sideViaduct.rotation.y = Math.PI / 2;
    sideViaduct.position.set(-27.5, 2.3, -10);
    this.scene.add(sideViaduct);

    // Iconic Crimson Torii Welcome Archway framing the entrance to the Sakura Promenade!
    const torii = buildToriiGate(this.toonGrad);
    torii.position.set(-13.8, 2.5, -35);
    this.scene.add(torii);

    // Streetlamps + draped glowing fairy lights + benches + alternating Sakura & Emerald trees!
    let prevLampTop = null;
    let treeToggle = 0;
    for (let z = 18; z >= -82; z -= 12) {
      const lamp = buildStreetLamp(this.mats.darkIron, this.mats.lampGlow, 4.3);
      lamp.position.set(-7.6, 2.5, z);
      this.scene.add(lamp);

      const curTop = new THREE.Vector3(-7.6, 2.5 + 4.9, z);
      if (prevLampTop) {
        this.scene.add(buildFairyString(prevLampTop, curTop, this.mats.fairyGlow));
      }
      prevLampTop = curTop;

      if (z > -78) {
        const bench = buildParkBench(this.mats.wood, this.mats.darkIron);
        bench.position.set(-8.6, 2.5, z - 6);
        bench.rotation.y = Math.PI / 2;
        this.scene.add(bench);
      }

      if (z > -38 || z < -68) {
        const isSakura = treeToggle % 2 === 0;
        const tree = buildAnimeTree(
          this.mats.trunk,
          isSakura ? this.mats.sakuraFoliage : this.mats.greenFoliage,
          0.95 + rand() * 0.28,
          rand
        );
        tree.position.set(-15.0 + (rand() - 0.5) * 1.4, 2.5, z - 2);
        this.scene.add(tree);
        this.animated.trees.push(tree);
        treeToggle++;
      }
    }

    // Half-timbered Ghibli riverside townhouses with café awnings lining the West skyline
    let idx = 0;
    for (let z = 16; z >= -86; z -= 11) {
      const xOff = (z <= -42 && z >= -68) ? -38.5 : -33.0;
      const b = buildAnimeTownhouse(
        9.2, 10 + rand() * 7.5, 9.2,
        this.mats.facades[idx % 3],
        this.mats.roofTile,
        this.mats.awnings[idx % 3],
        this.mats.stoneWarm,
        1,
        rand
      );
      b.position.set(xOff, 2.4, z);
      this.scene.add(b);
      idx++;
    }
  }

  _buildArrivalSkySign() {
    const tex = createSkyCrestTexture(
      "SOUMYADIP SARKAR",
      "DATA ANALYST  ·  ANIME WORLD PORTFOLIO"
    );
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 5.2), mat);
    plane.position.set(1.2, 12.6, -17.5);
    plane.rotation.y = 0.24;
    this.scene.add(plane);
    this.animated.skySign = plane;
  }

  _buildAboutPagodaCourtyard() {
    const px = -22.8;
    const pz = -56;
    const g = new THREE.Group();
    g.position.set(px, 2.5, pz);

    // Stepped circular sakura courtyard terrace
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.5, 0.38, 24), this.mats.stoneWarm);
    step1.position.y = 0.19;
    step1.receiveShadow = true;
    g.add(step1);

    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.36, 24), this.mats.stoneMasonry);
    step2.position.y = 0.56;
    step2.receiveShadow = true;
    g.add(step2);

    // Traditional anime curved pagoda pavilion (crimson pillars + 2-tier scalloped roof!)
    const crimson = new THREE.MeshToonMaterial({ color: 0xc94852, gradientMap: this.toonGrad });
    const colR = 5.4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.8, 10), crimson);
      col.position.set(Math.cos(a) * colR, 3.05, Math.sin(a) * colR);
      col.castShadow = true;
      g.add(col);

      // Hanging glowing paper lantern under each eave corner!
      const lant = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), this.mats.lampGlow);
      lant.scale.set(0.85, 1.2, 0.85);
      lant.position.set(Math.cos(a) * (colR + 0.9), 4.75, Math.sin(a) * (colR + 0.9));
      g.add(lant);
    }

    // Two-tiered sweeping pagoda roof
    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 2.5, 6), this.mats.roofTile);
    lowerRoof.position.y = 6.4;
    lowerRoof.castShadow = true;
    g.add(lowerRoof);

    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.2, 6), this.mats.roofTile);
    upperRoof.position.y = 8.4;
    upperRoof.castShadow = true;
    g.add(upperRoof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), this.mats.lampGlow);
    finial.position.y = 9.8;
    g.add(finial);

    // Lush flanking Sakura Cherry Blossom trees raining petals around the pavilion!
    const rand = seededRandom(555);
    [[-6.8, 7.2], [-6.8, -7.2], [1.5, 9.2], [1.5, -9.2]].forEach(([tx, tz]) => {
      const sTree = buildAnimeTree(this.mats.trunk, this.mats.sakuraFoliage, 1.05, rand);
      sTree.position.set(tx, 0, tz);
      g.add(sTree);
      this.animated.trees.push(sTree);
    });

    const glow = new THREE.PointLight(0xffbe7b, 2.4, 24, 1.3);
    glow.position.set(0, 4.4, 0);
    g.add(glow);

    // 2 Large Readable Glowing Story Shrines right in front of the pagoda
    const shrineSpecs = [
      {
        x: 5.4, z: 5.4, rotY: 1.18, accent: "#ffc470", kind: "about",
        kicker: "Origin & Schooling",
        title: "About Me & Education",
        lines: [
          "BHSM · Guru Nanak Institute of Hotel Management, Kolkata (2016–2019)",
          "Data Analyst based in Bangalore & Kolkata · English, Bengali & Hindi",
          "Google Data Analytics, Cybersecurity, Excel Advanced & Power BI Certified",
        ],
      },
      {
        x: 5.4, z: -5.4, rotY: 1.88, accent: "#f9a8d4", kind: "experience",
        kicker: "Career Journey · 2021–2026",
        title: "From Operations to Data",
        lines: [
          "Startek (Bangalore) · Senior Operations Executive (2025–2026)",
          "Alorica (Bangalore) · 1,000+ CRM/Excel records, +15% data quality",
          "Teleperformance & Academic Content Writer (Kolkata · 2021–2023)",
        ],
      },
    ];

    shrineSpecs.forEach((cfg) => {
      const stand = new THREE.Group();
      stand.position.set(cfg.x, 0, cfg.z);
      stand.rotation.y = cfg.rotY;

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 1.0), this.mats.stoneWarm);
      plinth.position.y = 0.45;
      plinth.castShadow = true;
      stand.add(plinth);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.55, 3.05, 0.26), this.mats.darkIron);
      frame.position.y = 2.42;
      frame.castShadow = true;
      stand.add(frame);

      const tex = createShrinePlaqueTexture(cfg.kicker, cfg.title, cfg.lines, cfg.accent);
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(4.28, 2.82),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      board.position.set(0, 2.42, 0.15);
      stand.add(board);

      this._registerClickable(board, { kind: cfg.kind, highlightMesh: frame });
      this._registerClickable(frame, { kind: cfg.kind, highlightMesh: frame });
      g.add(stand);
    });

    // Center floating Story Orb
    const centerPlaque = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 1.5, 8), this.mats.brass);
    centerPlaque.position.y = 1.45;
    g.add(centerPlaque);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), this.mats.lampGlow);
    orb.position.y = 3.05;
    g.add(orb);
    this.animated.totems.push({ mesh: orb, baseY: 3.05, speed: 1.2, phase: 0 });
    this._registerClickable(centerPlaque, { kind: "about", highlightMesh: centerPlaque });
    this._registerClickable(orb, { kind: "about", highlightMesh: centerPlaque });

    this.scene.add(g);
  }

  _buildSkillBridge() {
    const bridgeZ = -92;
    const bridge = buildStoneArchBridge({
      spanLength: 23,
      deckWidth: 10.8,
      deckHeight: 2.5,
      archCount: 3,
      stoneMat: this.mats.stoneMasonry,
      trimMat: this.mats.stoneWarm,
      pavingMat: this.mats.pavingBridge,
      lampGlowMat: this.mats.lampGlow,
      darkIronMat: this.mats.darkIron,
      withLamps: false,
    });
    bridge.position.set(3.2, 0, bridgeZ);
    this.scene.add(bridge);

    // 4 Glowing Anime Skill Relics with Crisp Floating 3D Labels right on the bridge!
    const totemPositions = [
      { x: -1.6, z: bridgeZ - 4.7 },
      { x: -1.6, z: bridgeZ + 4.7 },
      { x: 7.4,  z: bridgeZ - 4.7 },
      { x: 7.4,  z: bridgeZ + 4.7 },
    ];
    const badgeColors = ["#ffc470", "#7dd3fc", "#f9a8d4", "#6ee7b7"];

    totemPositions.forEach((pos, idx) => {
      const skill = this.skills[idx];
      if (!skill) return;

      const tg = new THREE.Group();
      tg.position.set(pos.x, 3.45, pos.z);

      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.4, 1.25), this.mats.stoneWarm);
      ped.position.y = 0.7;
      ped.castShadow = true;
      tg.add(ped);

      const mat = new THREE.MeshStandardMaterial({
        color: skill.iconColor,
        emissive: skill.iconColor,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.4,
        flatShading: true,
      });

      const geos = [
        new THREE.OctahedronGeometry(0.76, 0),
        new THREE.IcosahedronGeometry(0.72, 0),
        new THREE.DodecahedronGeometry(0.70, 0),
        new THREE.TorusKnotGeometry(0.52, 0.16, 42, 8),
      ];
      const icon = new THREE.Mesh(geos[idx % geos.length], mat);
      icon.position.y = 2.35;
      icon.castShadow = true;
      tg.add(icon);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.045, 6, 26), this.mats.brass);
      halo.position.y = 2.35;
      halo.rotation.x = Math.PI / 3;
      tg.add(halo);

      // Crisp floating 3D Skill Name Banner directly above each crystal!
      const badgeTex = createFloatingBadgeTexture(skill.shortLabel, badgeColors[idx % badgeColors.length]);
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.85),
        new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, side: THREE.DoubleSide })
      );
      badge.position.y = idx < 2 ? 3.85 : 4.65;
      badge.rotation.y = -Math.PI / 2;
      tg.add(badge);

      this.animated.totems.push({ mesh: icon, halo, baseY: 2.35, speed: 0.95 + idx * 0.18, phase: idx * 1.4 });
      this._registerClickable(icon, { kind: "skill", data: skill, highlightMesh: ped });
      this._registerClickable(badge, { kind: "skill", data: skill, highlightMesh: ped });
      this._registerClickable(ped, { kind: "skill", data: skill, highlightMesh: ped });

      this.scene.add(tg);
    });
  }

  _buildEastBankAndMonsoonShrine(rand) {
    const eastStart = -76;
    const eastEnd = this.pierStartZ + 4;
    const eastLen = Math.abs(eastEnd - eastStart);
    const eastCenterZ = (eastStart + eastEnd) / 2;

    const quay = new THREE.Mesh(new THREE.BoxGeometry(48, 3.4, eastLen), this.mats.stoneMasonry);
    quay.position.set(36.5, 0.7, eastCenterZ);
    quay.receiveShadow = true;
    this.scene.add(quay);

    const walkway = new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, eastLen - 1), this.mats.paving);
    walkway.position.set(24.8, 2.42, eastCenterZ);
    walkway.receiveShadow = true;
    this.scene.add(walkway);

    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, eastLen), this.mats.stoneWarm);
    curb.position.set(12.95, 2.52, eastCenterZ);
    curb.castShadow = true;
    curb.receiveShadow = true;
    this.scene.add(curb);

    // --- ZONE 3: MONSOON SKY OBSERVATORY (Weathering With You Shrine Vibe!) ---
    const rotunda = new THREE.Group();
    rotunda.position.set(31, 2.5, -124);

    // Luminous turquoise water reflection ring around the shrine base!
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(11.4, 11.8, 0.28, 32),
      new THREE.MeshBasicMaterial({ color: 0x4ba3c3 })
    );
    pool.position.y = 0.14;
    rotunda.add(pool);

    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(10.0, 10.6, 0.48, 32), this.mats.stoneWarm);
    base1.position.y = 0.34;
    base1.receiveShadow = true;
    rotunda.add(base1);

    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(8.3, 8.8, 0.44, 32), this.mats.stoneMasonry);
    base2.position.y = 0.74;
    base2.receiveShadow = true;
    rotunda.add(base2);

    const rad = 7.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 6.2, 10), this.mats.stoneWarm);
      col.position.set(Math.cos(a) * rad, 3.9, Math.sin(a) * rad);
      col.castShadow = true;
      rotunda.add(col);
    }

    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.3, 8, 32), this.mats.brass);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 7.1;
    rotunda.add(crownRing);

    const glassDome = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
      this.mats.glass
    );
    glassDome.position.y = 7.0;
    rotunda.add(glassDome);

    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.06, 0.09, 6, 28, Math.PI), this.mats.brass);
      rib.rotation.y = (i * Math.PI) / 4;
      rib.position.y = 7.0;
      rotunda.add(rib);
    }

    // Animated anime monsoon cloud + shimmering rain + rising golden-orange onion market bars!
    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(0, 5.9, 0);
    const cloudMat = new THREE.MeshToonMaterial({
      color: 0x5c72b5,
      emissive: 0x263266,
      emissiveIntensity: 0.45,
      gradientMap: this.toonGrad,
    });
    [[0, 0.2, 0, 1.6], [-1.35, -0.1, 0.35, 1.18], [1.3, -0.05, -0.25, 1.22], [0.35, 0.55, 0.75, 1.08], [-0.55, 0.35, -0.8, 1.02]]
      .forEach(([x, y, z, r]) => {
        const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
        p.position.set(x, y, z);
        cloudGroup.add(p);
      });
    rotunda.add(cloudGroup);
    this.animated.cloudGroup = cloudGroup;

    const dropCount = 110;
    const dropPos = new Float32Array(dropCount * 3);
    for (let i = 0; i < dropCount; i++) {
      const ang = rand() * Math.PI * 2;
      const rr = rand() * 2.5;
      dropPos[i * 3] = Math.cos(ang) * rr;
      dropPos[i * 3 + 1] = 1.6 + rand() * 4.2;
      dropPos[i * 3 + 2] = Math.sin(ang) * rr;
    }
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute("position", new THREE.BufferAttribute(dropPos, 3));
    const rainDrops = new THREE.Points(dropGeo, new THREE.PointsMaterial({
      color: 0xc4f1ff, size: 0.2, transparent: true, opacity: 0.9,
    }));
    rotunda.add(rainDrops);
    this.animated.rainDrops = rainDrops;

    const barMat = new THREE.MeshStandardMaterial({
      color: 0xffa652,
      emissive: 0xd96b27,
      emissiveIntensity: 0.48,
      roughness: 0.3,
    });
    const centerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.55, 24), this.mats.darkIron);
    centerPlinth.position.y = 1.18;
    rotunda.add(centerPlinth);

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.42), barMat);
      bar.position.set(Math.cos(a) * 2.35, 1.9, Math.sin(a) * 2.35);
      bar.castShadow = true;
      rotunda.add(bar);
      this.animated.onionBars.push({ mesh: bar, phase: (i / 16) * Math.PI * 2 });
    }

    const obsLight = new THREE.PointLight(0xffb56b, 3.0, 30, 1.3);
    obsLight.position.set(0, 4.4, 0);
    rotunda.add(obsLight);

    // Clickable Monsoon to Plate Flagship Billboard right outside the observatory
    const flagship = this.projects.find((p) => p.name === "monsoon-to-plate") || this.projects[0];
    const flagFrame = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.68, 0.28), this.mats.brass);
    flagFrame.position.set(-7.6, 2.8, 4.5);
    flagFrame.rotation.y = -0.82;
    flagFrame.castShadow = true;
    rotunda.add(flagFrame);

    if (flagship) {
      const flagTex = createProjectShrinePoster({ ...flagship, featured: true }, 0);
      const flagScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(5.1, 3.44),
        new THREE.MeshBasicMaterial({ map: flagTex })
      );
      flagScreen.position.set(0, 0, 0.16);
      flagFrame.add(flagScreen);

      this._registerClickable(flagScreen, { kind: "project", data: flagship, highlightMesh: flagFrame });
      this._registerClickable(centerPlinth, { kind: "project", data: flagship, highlightMesh: flagFrame });
    }

    this.scene.add(rotunda);

    // Charming Ghibli half-timbered townhomes with striped awnings framing the East backdrop
    let idx = 0;
    for (let z = -86; z >= this.pierStartZ + 10; z -= 15) {
      const b = buildAnimeTownhouse(
        10.5, 10.5 + rand() * 8.5, 10.2,
        this.mats.facades[idx % 3],
        this.mats.roofTile,
        this.mats.awnings[idx % 3],
        this.mats.stoneWarm,
        -1,
        rand
      );
      b.position.set(49 + rand() * 2.5, 2.4, z);
      this.scene.add(b);
      idx++;
    }
  }

  _buildProjectBoulevard(rand) {
    this.projectKiosks = [];

    // Fairy-lit streetlamps, benches & alternating Sakura + Emerald trees along the gallery waterfront
    let prevTop = null;
    let tIdx = 0;
    for (let z = -138; z >= this.galleryEndZ + 6; z -= 14) {
      const lamp = buildStreetLamp(this.mats.darkIron, this.mats.lampGlow, 4.4);
      lamp.position.set(13.4, 2.5, z);
      this.scene.add(lamp);

      const curTop = new THREE.Vector3(13.4, 2.5 + 5.0, z);
      if (prevTop) this.scene.add(buildFairyString(prevTop, curTop, this.mats.fairyGlow));
      prevTop = curTop;

      const bench = buildParkBench(this.mats.wood, this.mats.darkIron);
      bench.position.set(14.3, 2.5, z - 7);
      bench.rotation.y = -Math.PI / 2;
      this.scene.add(bench);

      const isSakura = tIdx % 2 === 0;
      const tree = buildAnimeTree(
        this.mats.trunk,
        isSakura ? this.mats.sakuraFoliage : this.mats.greenFoliage,
        0.95 + rand() * 0.25,
        rand
      );
      tree.position.set(34.8 + (rand() - 0.5) * 2.5, 2.5, z);
      this.scene.add(tree);
      this.animated.trees.push(tree);
      tIdx++;
    }

    // Dynamically generate one richly detailed 3D Anime Exhibition Shrine per GitHub repo!
    const total = this.projects.length;
    this.projects.forEach((proj, idx) => {
      const kz = this.galleryStartZ - idx * this.kioskSpacing;
      const kx = 25.0;
      const kiosk = new THREE.Group();
      kiosk.position.set(kx, 2.5, kz);
      kiosk.rotation.y = -0.58;

      const isTop = proj.featured || proj.name === "monsoon-to-plate";
      const pedH = isTop ? 1.25 : 0.92;
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(5.3, pedH, 1.2),
        isTop ? this.mats.brass : this.mats.stoneWarm
      );
      pedestal.position.y = pedH / 2;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      kiosk.add(pedestal);

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, 3.78, 0.28),
        isTop ? this.mats.brass : this.mats.darkIron
      );
      frame.position.y = pedH + 1.98;
      frame.castShadow = true;
      kiosk.add(frame);

      const tex = createProjectShrinePoster(proj, idx);
      const poster = new THREE.Mesh(
        new THREE.PlaneGeometry(5.22, 3.52),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      poster.position.set(0, pedH + 1.98, 0.16);
      kiosk.add(poster);

      // Sloped miniature shrine eave hood + warm glowing light bar
      const eave = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.22, 0.92), this.mats.roofTile);
      eave.position.set(0, pedH + 4.02, 0.18);
      eave.rotation.x = 0.15;
      kiosk.add(eave);

      const hoodGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.18), this.mats.lampGlow);
      hoodGlow.position.set(0, pedH + 3.88, 0.36);
      kiosk.add(hoodGlow);

      // Floating glowing anime crystal above live or flagship repos
      if (proj.live || isTop) {
        const gemMat = new THREE.MeshStandardMaterial({
          color: proj.live ? 0x6ee7b7 : 0xfbbf24,
          emissive: proj.live ? 0x34d399 : 0xf59e0b,
          emissiveIntensity: 0.72,
          roughness: 0.2,
        });
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), gemMat);
        gem.position.set(0, pedH + 4.82, 0.1);
        kiosk.add(gem);
        this.animated.kioskGems.push({ mesh: gem, baseY: pedH + 4.82, phase: idx * 0.9 });
      }

      const tKiosk = lerp(0.66, 0.89, total > 1 ? idx / (total - 1) : 0.5);
      this._registerClickable(poster, { kind: "project", data: proj, focusProgress: tKiosk, highlightMesh: frame });
      this._registerClickable(frame, { kind: "project", data: proj, focusProgress: tKiosk, highlightMesh: frame });

      this.projectKiosks.push({ project: proj, group: kiosk, progress: tKiosk });
      this.scene.add(kiosk);
    });
  }

  _buildSunsetLighthousePier(rand) {
    const startZ = this.pierStartZ;
    const endZ = this.lighthouseZ + 6;
    const pierLen = Math.abs(endZ - startZ);
    const midZ = (startZ + endZ) / 2;

    const pierGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.38, pierLen + 4), this.mats.pierWood);
    deck.position.set(0, 2.35, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pierGroup.add(deck);

    for (let z = -pierLen / 2; z <= pierLen / 2; z += 5.5) {
      for (const sx of [-2.5, 2.5]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.2, 8), this.mats.wood);
        piling.position.set(sx, 0.8, z);
        pierGroup.add(piling);

        if (Math.abs(z) % 11 < 6) {
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), this.mats.lampGlow);
          lantern.position.set(sx, 3.08, z);
          pierGroup.add(lantern);
        }
      }
    }
    pierGroup.position.set(8.5, 0, midZ);
    pierGroup.rotation.y = 0.28;
    this.scene.add(pierGroup);

    // Striped Anime Sunset Lighthouse on rocky islet with sakura tree & feathered golden beam
    const lh = new THREE.Group();
    lh.position.set(0.5, 0, this.lighthouseZ);

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(7.0, 1), this.mats.stoneWarm);
    rock.scale.set(1.32, 0.45, 1.32);
    rock.position.y = 0.9;
    rock.receiveShadow = true;
    lh.add(rock);

    const cream = new THREE.MeshToonMaterial({ color: 0xf7e7d4, gradientMap: this.toonGrad });
    [
      { y: 3.4, r0: 2.8, r1: 2.45, mat: cream },
      { y: 7.0, r0: 2.45, r1: 2.15, mat: this.mats.terracotta },
      { y: 10.6, r0: 2.15, r1: 1.85, mat: cream },
      { y: 14.2, r0: 1.85, r1: 1.55, mat: this.mats.terracotta },
    ].forEach((b) => {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(b.r1, b.r0, 3.6, 16), b.mat);
      seg.position.y = b.y;
      seg.castShadow = true;
      lh.add(seg);
    });

    const deckRing = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.0, 0.5, 16), this.mats.darkIron);
    deckRing.position.y = 16.2;
    lh.add(deckRing);

    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 2.35, 14), this.mats.lampGlow);
    lanternGlass.position.y = 17.6;
    lh.add(lanternGlass);

    const cupola = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.3, 14), this.mats.roofTile);
    cupola.position.y = 19.9;
    lh.add(cupola);

    const beamPivot = new THREE.Group();
    beamPivot.position.y = 17.6;
    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float along = smoothstep(0.0, 0.85, vUv.y);
          float alpha = along * along * 0.28;
          vec3 col = mix(vec3(1.0, 0.84, 0.56), vec3(1.0, 0.96, 0.82), along);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    for (const dir of [-1, 1]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(5.6, 40, 22, 1, true), beamMat);
      cone.rotation.z = dir * (Math.PI / 2);
      cone.position.x = dir * 20.2;
      beamPivot.add(cone);
    }
    lh.add(beamPivot);
    this.animated.lighthouseBeam = beamPivot;

    const lhLight = new THREE.PointLight(0xffd28a, 3.2, 44, 1.3);
    lhLight.position.set(0, 17.6, 0);
    lh.add(lhLight);

    this._registerClickable(lanternGlass, { kind: "contact", highlightMesh: deckRing });
    this._registerClickable(rock, { kind: "contact", highlightMesh: deckRing });

    const sTree = buildAnimeTree(this.mats.trunk, this.mats.sakuraFoliage, 0.88, rand);
    sTree.position.set(-4.3, 2.1, 2.2);
    lh.add(sTree);
    this.animated.trees.push(sTree);

    this.scene.add(lh);
  }

  _buildLivingAtmosphere(rand) {
    // 1. Riverboats gliding calmly along the river
    [
      { x: 3.4, zMin: -75, zMax: 24, speed: 1.5, dir: -1, z: 3 },
      { x: -1.8, zMin: this.pierStartZ, zMax: -108, speed: 1.3, dir: 1, z: -155 },
      { x: 5.2, zMin: this.pierStartZ - 10, zMax: -112, speed: 1.1, dir: -1, z: -195 },
    ].forEach((cfg) => {
      const boat = buildRiverBoat(this.mats.wood, this.mats.sail, this.mats.lampGlow);
      boat.position.set(cfg.x, 0.05, cfg.z);
      boat.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
      this.scene.add(boat);
      this.animated.boats.push({ mesh: boat, ...cfg, phase: rand() * 6 });
    });

    // 2. Floating glowing Japanese paper lanterns (Tōrō Nagashi) drifting peacefully on the river!
    for (let i = 0; i < 22; i++) {
      const lant = buildFloatingPaperLantern(this.mats.lampGlow);
      const lx = -3.5 + rand() * 13.5;
      const lz = 22 - rand() * (Math.abs(this.lighthouseZ) + 10);
      lant.position.set(lx, 0.04, lz);
      this.scene.add(lant);
      this.animated.lanterns.push({
        mesh: lant,
        speed: 0.35 + rand() * 0.45,
        phase: rand() * Math.PI * 2,
        zMin: this.lighthouseZ - 15,
        zMax: 26,
      });
    }

    // 3. Soaring stylized origami anime birds
    for (let i = 0; i < 14; i++) {
      const bird = buildOrigamiBird(this.mats.bird);
      bird.scale.setScalar(0.68 + rand() * 0.45);
      this.scene.add(bird);
      this.animated.birds.push({
        mesh: bird,
        cx: (rand() - 0.5) * 40,
        cy: 15 + rand() * 14,
        cz: -20 - rand() * (Math.abs(this.lighthouseZ) - 20),
        radius: 18 + rand() * 34,
        angle: rand() * Math.PI * 2,
        speed: 0.22 + rand() * 0.22,
        flapSpeed: 5.2 + rand() * 2.4,
      });
    }

    // 4. 460 Swirling Pink Sakura (Cherry Blossom) Petals drifting across the sunset wind!
    const petalCount = 460;
    const petalPos = new Float32Array(petalCount * 3);
    const petalSpeeds = new Float32Array(petalCount);
    for (let i = 0; i < petalCount; i++) {
      petalPos[i * 3] = (rand() - 0.5) * 95;
      petalPos[i * 3 + 1] = 1.5 + rand() * 22;
      petalPos[i * 3 + 2] = 30 - rand() * (Math.abs(this.lighthouseZ) + 55);
      petalSpeeds[i] = 0.6 + rand() * 0.9;
    }
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute("position", new THREE.BufferAttribute(petalPos, 3));
    const sakura = new THREE.Points(petalGeo, new THREE.PointsMaterial({
      color: 0xffc2d8,
      size: 0.26,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }));
    sakura.userData.speeds = petalSpeeds;
    this.scene.add(sakura);
    this.animated.sakura = sakura;

    // 5. Shimmering Warm Golden Fireflies rising softly over the river & promenades
    const ffCount = 260;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = (rand() - 0.5) * 85;
      ffPos[i * 3 + 1] = 1.0 + rand() * 12;
      ffPos[i * 3 + 2] = 28 - rand() * (Math.abs(this.lighthouseZ) + 50);
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
    const fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({
      color: 0xffe49e,
      size: 0.24,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.scene.add(fireflies);
    this.animated.fireflies = fireflies;
  }

  _registerClickable(mesh, meta) {
    mesh.userData.interactive = meta;
    this.clickables.push(mesh);
  }

  /* ----------------------------------------------------------- camera & traveler path */

  _buildCameraSpline() {
    const gStart = this.galleryStartZ;
    const gMid = (this.galleryStartZ + this.galleryEndZ) / 2;
    const gEnd = this.galleryEndZ;
    const pStart = this.pierStartZ;
    const lhZ = this.lighthouseZ;

    const camPts = [
      new THREE.Vector3(10.5,  6.4,  20),          // 0: Welcome Overlook
      new THREE.Vector3(2.8,   4.8,  -4),          // 1: gliding across river
      new THREE.Vector3(-1.5,  4.4, -22),          // 2: passing beneath stone arch
      new THREE.Vector3(-10.2, 5.2, -38),          // 3: passing through crimson Torii gate
      new THREE.Vector3(-9.6,  5.3, -55),          // 4: About Me & Schooling Sakura Courtyard
      new THREE.Vector3(-10.2, 5.2, -76),          // 5: strolling toward Grand Bridge
      new THREE.Vector3(-6.2,  5.9, -92),          // 6: Skills (Grand Lantern Arch Bridge)
      new THREE.Vector3(5.5,   5.9, -92),          // 7: crossing bridge center
      new THREE.Vector3(16.8,  5.8, -98),          // 8: East Bank Plaza
      new THREE.Vector3(15.2,  6.4, -112),         // 9: Flagship Monsoon Sky Observatory
      new THREE.Vector3(17.6,  5.5, -134),         // 10: entering Project Boulevard
      new THREE.Vector3(17.8,  5.1, gStart + 12),  // 11: Projects Boulevard
      new THREE.Vector3(17.8,  5.0, gMid),         // 12: mid gallery
      new THREE.Vector3(17.6,  5.0, gEnd + 2),     // 13: end gallery
      new THREE.Vector3(10.8,  5.0, pStart - 6),   // 14: stepping onto timber pier
      new THREE.Vector3(6.8,   5.3, pStart - 16),  // 15: Sunset Lighthouse Pier
    ];

    const lookPts = [
      new THREE.Vector3(-1.5,  6.5, -28),          // 0
      new THREE.Vector3(-4.5,  5.2, -32),          // 1
      new THREE.Vector3(-12.5, 4.7, -46),          // 2
      new THREE.Vector3(-19.5, 4.9, -56),          // 3
      new THREE.Vector3(-23.0, 5.0, -56),          // 4: Story Pagoda & Schooling shrines
      new THREE.Vector3(-3.0,  5.0, -92),          // 5
      new THREE.Vector3(9.5,   5.2, -92),          // 6: Skill Crystals & Labels
      new THREE.Vector3(19.0,  5.3, -98),          // 7
      new THREE.Vector3(27.0,  5.5, -118),         // 8
      new THREE.Vector3(31.2,  5.4, -124),         // 9: Monsoon Observatory
      new THREE.Vector3(25.2,  4.8, gStart - 4),   // 10
      new THREE.Vector3(25.0,  4.7, gStart - 10),  // 11: Project Shrines
      new THREE.Vector3(25.0,  4.6, gMid - 10),    // 12
      new THREE.Vector3(24.2,  4.6, gEnd - 9),     // 13
      new THREE.Vector3(1.5,   7.4, lhZ),          // 14
      new THREE.Vector3(0.5,   8.8, lhZ),          // 15: Lighthouse
    ];

    // Ground-level trail spline for our 3D Anime Traveler Character (walks along promenades, bridge & pier!)
    const walkPts = [
      new THREE.Vector3(-10.5, 2.52,  6),          // standing gracefully on sunlit West Promenade at arrival!
      new THREE.Vector3(-11.2, 2.52, -18),
      new THREE.Vector3(-12.8, 2.52, -35),         // passing right beneath the Crimson Torii Gate!
      new THREE.Vector3(-12.2, 2.52, -55),         // pausing beside the Sakura Story Pagoda!
      new THREE.Vector3(-11.0, 2.52, -78),
      new THREE.Vector3(-4.0,  2.65, -92),         // walking across the Grand Skill Arch Bridge!
      new THREE.Vector3(6.0,   2.65, -92),
      new THREE.Vector3(17.5,  2.52, -98),
      new THREE.Vector3(18.5,  2.52, -119),        // admiring the Monsoon Sky Observatory!
      new THREE.Vector3(18.8,  2.52, gStart + 2),  // strolling down the Fairy-Lit Project Boulevard!
      new THREE.Vector3(18.8,  2.52, gMid - 4),
      new THREE.Vector3(18.2,  2.52, gEnd - 4),
      new THREE.Vector3(9.6,   2.55, pStart - 12), // walking out onto the Sunset Pier!
      new THREE.Vector3(5.2,   2.55, pStart - 25), // standing at the tip gazing at the Lighthouse!
    ];

    this.camCurve = new THREE.CatmullRomCurve3(camPts, false, "catmullrom", 0.45);
    this.lookCurve = new THREE.CatmullRomCurve3(lookPts, false, "catmullrom", 0.45);
    this.walkCurve = new THREE.CatmullRomCurve3(walkPts, false, "catmullrom", 0.4);

    const findT = (targetPt, lo = 0, hi = 1) => {
      let bestT = lo;
      let bestD = Infinity;
      for (let i = 0; i <= 320; i++) {
        const t = lo + ((hi - lo) * i) / 320;
        const d = this.camCurve.getPointAt(t).distanceToSquared(targetPt);
        if (d < bestD) { bestD = d; bestT = t; }
      }
      return bestT;
    };

    const tWelcome  = 0.0;
    const tAbout    = findT(camPts[4], 0.10, 0.40);
    const tSkills   = findT(camPts[6], 0.25, 0.55);
    const tFlagship = findT(camPts[9], 0.38, 0.70);
    const tProjects = findT(camPts[11], 0.50, 0.85);
    const tContact  = 1.0;

    this.zones = [
      { id: "welcome",  label: "Welcome",   t: tWelcome,  range: [0.00, (tWelcome + tAbout) * 0.5] },
      { id: "about",    label: "About Me",  t: tAbout,    range: [(tWelcome + tAbout) * 0.5, (tAbout + tSkills) * 0.5] },
      { id: "skills",   label: "Skills",    t: tSkills,   range: [(tAbout + tSkills) * 0.5, (tSkills + tFlagship) * 0.5] },
      { id: "flagship", label: "Flagship",  t: tFlagship, range: [(tSkills + tFlagship) * 0.5, (tFlagship + tProjects) * 0.5] },
      { id: "projects", label: "Projects",  t: tProjects, range: [(tFlagship + tProjects) * 0.5, (tProjects + tContact) * 0.5 + 0.08] },
      { id: "contact",  label: "Connect",   t: tContact,  range: [(tProjects + tContact) * 0.5 + 0.08, 1.01] },
    ];

    this.projectKiosks.forEach((entry) => {
      const targetZ = entry.group.position.z + 9.2;
      let bestT = tProjects;
      let bestDist = Infinity;
      for (let s = Math.floor(tProjects * 200); s <= 194; s++) {
        const t = s / 200;
        const d = Math.abs(this.camCurve.getPointAt(t).z - targetZ);
        if (d < bestDist) { bestDist = d; bestT = t; }
      }
      entry.progress = bestT;
      entry.group.traverse((child) => {
        if (child.userData.interactive) child.userData.interactive.focusProgress = bestT;
      });
    });

    this.clickables.forEach((mesh) => {
      const m = mesh.userData.interactive;
      if (!m) return;
      if (m.kind === "about" || m.kind === "experience") m.focusProgress = tAbout;
      else if (m.kind === "skill") m.focusProgress = tSkills;
      else if (m.kind === "contact") m.focusProgress = tContact;
    });

    this._applySplineCamera(0, true);
    this._updateTraveler(0, 0, 0);
  }

  /* ----------------------------------------------------------- controls */

  _bindEvents() {
    window.addEventListener("resize", () => this._resize());

    window.addEventListener("wheel", (e) => {
      if (this._isOverlayOpen() || this.freeMode) return;
      this.autoTour = false;
      this.cb.onAutoTourChange?.(false);
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      this.targetProgress = clamp(this.targetProgress + delta * 0.00022, 0, 1);
    }, { passive: true });

    this.canvas.addEventListener("pointerdown", (e) => {
      if (this._isOverlayOpen()) return;
      this.dragging = true;
      this.dragMoved = false;
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.canvas.addEventListener("pointermove", (e) => {
      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

      if (this.dragging) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        if (Math.hypot(dx, dy) > 5) this.dragMoved = true;

        if (this.freeMode) {
          this.freeYaw -= dx * 0.0042;
          this.freePitch = clamp(this.freePitch - dy * 0.0032, -0.55, 0.55);
        } else {
          this.autoTour = false;
          this.cb.onAutoTourChange?.(false);
          this.targetProgress = clamp(this.targetProgress + (-dx * 0.00055) + (-dy * 0.00045), 0, 1);
        }
        this.dragStart = { x: e.clientX, y: e.clientY };
      } else if (!this._isOverlayOpen()) {
        this._checkHover();
      }
    });

    this.canvas.addEventListener("pointerup", (e) => {
      const wasClick = this.dragging && !this.dragMoved;
      this.dragging = false;
      try { this.canvas.releasePointerCapture?.(e.pointerId); } catch {}
      if (wasClick && !this._isOverlayOpen()) this._handleClick(e);
    });

    window.addEventListener("keydown", (e) => {
      if (this._isOverlayOpen()) return;
      if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;

      const k = e.key.toLowerCase();
      this.keys.add(k);

      if (!this.freeMode) {
        if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
          e.preventDefault();
          this.autoTour = false;
          this.cb.onAutoTourChange?.(false);
          this.targetProgress = clamp(this.targetProgress + 0.035, 0, 1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          this.autoTour = false;
          this.cb.onAutoTourChange?.(false);
          this.targetProgress = clamp(this.targetProgress - 0.035, 0, 1);
        } else if (e.key >= "1" && e.key <= "6") {
          const z = this.zones[Number(e.key) - 1];
          if (z) this.goToZone(z.id);
        }
      }
    });

    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
  }

  _isOverlayOpen() {
    return document.body.classList.contains("modal-open") || !document.body.classList.contains("entered");
  }

  _checkHover() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    const hit = hits.length && hits[0].distance < 74 ? hits[0].object : null;
    if (hit !== this.hoveredHit) {
      this.hoveredHit = hit;
      this.canvas.style.cursor = hit ? "pointer" : "grab";
    }
  }

  _handleClick(e) {
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    if (hits.length && hits[0].distance < 80) {
      const meta = hits[0].object.userData.interactive;
      if (meta) {
        this.autoTour = false;
        this.cb.onAutoTourChange?.(false);
        if (!this.freeMode && typeof meta.focusProgress === "number") {
          this.targetProgress = clamp(meta.focusProgress, 0, 1);
        }
        this.cb.onInspect?.(meta);
      }
    }
  }

  /* ----------------------------------------------------------- public API */

  goToZone(zoneId, instant = false) {
    const z = this.zones.find((item) => item.id === zoneId);
    if (!z) return;
    if (this.freeMode) this.setFreeMode(false);
    this.autoTour = false;
    this.cb.onAutoTourChange?.(false);
    this.targetProgress = z.t;
    if (instant) {
      this.progress = z.t;
      this._applySplineCamera(this.progress, true);
      this._notifyZone(true);
    }
  }

  goToProject(projectName, instant = false) {
    const entry = this.projectKiosks.find((k) => k.project.name === projectName);
    if (!entry) return false;
    if (this.freeMode) this.setFreeMode(false);
    this.autoTour = false;
    this.cb.onAutoTourChange?.(false);
    this.targetProgress = entry.progress;
    if (instant) {
      this.progress = entry.progress;
      this._applySplineCamera(this.progress, true);
      this._notifyZone(true);
    }
    return true;
  }

  stepZone(dir) {
    const idx = this.zones.findIndex((z) => z.id === this.activeZoneId);
    const next = clamp(idx + dir, 0, this.zones.length - 1);
    this.goToZone(this.zones[next].id);
  }

  toggleAutoTour() {
    if (this.freeMode) this.setFreeMode(false);
    this.autoTour = !this.autoTour;
    if (this.autoTour && this.targetProgress >= 0.98) this.targetProgress = 0;
    this.cb.onAutoTourChange?.(this.autoTour);
    return this.autoTour;
  }

  setFreeMode(enabled) {
    this.freeMode = enabled;
    if (enabled) {
      this.autoTour = false;
      this.cb.onAutoTourChange?.(false);
      const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, "YXZ");
      this.freeYaw = euler.y;
      this.freePitch = clamp(euler.x, -0.5, 0.5);
    }
    this.cb.onFreeModeChange?.(enabled);
  }

  toggleFreeMode() {
    this.setFreeMode(!this.freeMode);
    return this.freeMode;
  }

  _resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _applySplineCamera(t, snap = false) {
    const pos = this.camCurve.getPointAt(clamp(t, 0, 1));
    const look = this.lookCurve.getPointAt(clamp(t, 0, 1));
    if (snap) this.camera.position.copy(pos);
    else this.camera.position.lerp(pos, 0.14);

    const pLook = look.clone();
    pLook.x += this.smoothPointer.x * 1.45;
    pLook.y += this.smoothPointer.y * 0.85;
    this.camera.lookAt(pLook);
  }

  _updateTraveler(t, speed, elapsed) {
    if (!this.traveler) return;
    // Traveler glides gracefully slightly ahead along the promenade trail!
    const wt = clamp(t * 0.96 + 0.025, 0, 0.995);
    const pos = this.walkCurve.getPointAt(wt);
    const ahead = this.walkCurve.getPointAt(clamp(wt + 0.012, 0, 1));
    this.traveler.position.copy(pos);
    this.traveler.lookAt(ahead.x, pos.y, ahead.z);

    const { bodyRig, leftLeg, rightLeg, leftArm, rightArm, scarfSegments, spiritGroup } = this.traveler.userData;
    const walkAmp = clamp(speed * 260, 0, 1);
    const stride = Math.sin(elapsed * 9.5) * 0.52 * walkAmp;
    leftLeg.rotation.x = stride;
    rightLeg.rotation.x = -stride;
    leftArm.rotation.x = -stride * 0.8;
    rightArm.rotation.x = stride * 0.8;
    bodyRig.position.y = Math.abs(Math.sin(elapsed * 9.5)) * 0.08 * walkAmp + Math.sin(elapsed * 2.2) * 0.02;

    // Expressive fluttering crimson anime scarf reacting to wind + travel speed!
    scarfSegments.forEach((seg, i) => {
      const wave = Math.sin(elapsed * (5.2 + walkAmp * 4) - i * 0.95);
      seg.rotation.y = wave * (0.18 + i * 0.06);
      seg.rotation.x = 0.06 + Math.cos(elapsed * 4.4 - i * 0.8) * 0.09 + walkAmp * 0.12;
    });

    // Playful golden Spirit Companion orbiting the traveler
    spiritGroup.position.set(
      Math.cos(elapsed * 1.4) * 1.05,
      2.35 + Math.sin(elapsed * 2.6) * 0.24,
      Math.sin(elapsed * 1.4) * 0.85
    );
    spiritGroup.rotation.y = elapsed * 2.0;
  }

  _notifyZone(force = false) {
    const z = this.zones.find((item) => this.progress >= item.range[0] && this.progress < item.range[1])
      || this.zones[this.zones.length - 1];
    if (force || z.id !== this.activeZoneId) {
      this.activeZoneId = z.id;
      this.cb.onZoneChange?.(z);
    }
  }

  /* ----------------------------------------------------------- animation loop */

  start() {
    this.clock = new THREE.Clock();
    const tick = () => {
      this._raf = requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;
      this._update(dt, elapsed);
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  _update(dt, t) {
    this.sky.material.uniforms.uTime.value = t;
    this.water.material.uniforms.uTime.value = t;

    this.smoothPointer.x = lerp(this.smoothPointer.x, this.pointer.x, 1 - Math.exp(-dt * 4));
    this.smoothPointer.y = lerp(this.smoothPointer.y, this.pointer.y, 1 - Math.exp(-dt * 4));

    let moveSpeed = 0;
    if (this.freeMode) {
      const speed = 13.5 * dt;
      const forward = new THREE.Vector3(-Math.sin(this.freeYaw), 0, -Math.cos(this.freeYaw));
      const right = new THREE.Vector3(Math.cos(this.freeYaw), 0, -Math.sin(this.freeYaw));
      if (this.keys.has("w") || this.keys.has("arrowup")) this.camera.position.addScaledVector(forward, speed);
      if (this.keys.has("s") || this.keys.has("arrowdown")) this.camera.position.addScaledVector(forward, -speed);
      if (this.keys.has("d") || this.keys.has("arrowright")) this.camera.position.addScaledVector(right, speed);
      if (this.keys.has("a") || this.keys.has("arrowleft")) this.camera.position.addScaledVector(right, -speed);
      if (this.keys.has("e")) this.camera.position.y += speed * 0.55;
      if (this.keys.has("q")) this.camera.position.y -= speed * 0.55;

      this.camera.position.x = clamp(this.camera.position.x, -38, 48);
      this.camera.position.y = clamp(this.camera.position.y, 3.8, 30);
      this.camera.position.z = clamp(this.camera.position.z, this.lighthouseZ - 14, 30);

      this.camera.quaternion.setFromEuler(new THREE.Euler(this.freePitch, this.freeYaw, 0, "YXZ"));
    } else {
      if (this.autoTour && !this._isOverlayOpen()) {
        this.targetProgress = clamp(this.targetProgress + dt * 0.020, 0, 1);
        if (this.targetProgress >= 0.999) {
          this.autoTour = false;
          this.cb.onAutoTourChange?.(false);
        }
      }
      const prev = this.progress;
      this.progress = lerp(this.progress, this.targetProgress, 1 - Math.exp(-dt * 5.2));
      moveSpeed = Math.abs(this.progress - prev) / Math.max(dt, 0.001);
      this._applySplineCamera(this.progress, false);

      if (Math.abs(this.progress - prev) > 0.00005) {
        this.cb.onProgress?.(this.progress);
        this._notifyZone(false);
      }
    }

    this._updateTraveler(this.progress, moveSpeed, t);
    this.sky.mesh.position.copy(this.camera.position);

    // Shinkai elevated commuter train gliding peacefully across the sunset viaduct!
    if (this.animated.train) {
      this.animated.train.position.x += dt * 7.8;
      if (this.animated.train.position.x > 72) this.animated.train.position.x = -72;
    }

    // Swaying sakura & emerald trees
    for (const tree of this.animated.trees) {
      const c = tree.userData.crown;
      const p = tree.userData.phase;
      c.rotation.z = Math.sin(t * 1.2 + p) * 0.045;
      c.rotation.x = Math.cos(t * 0.9 + p) * 0.03;
    }

    // Floating Arrival Sky Crest gentle fade past Zone 0
    if (this.animated.skySign) {
      this.animated.skySign.position.y = 12.6 + Math.sin(t * 0.9) * 0.24;
      const fade = this.freeMode ? 1 : clamp(1 - (this.progress - 0.035) / 0.06, 0, 1);
      this.animated.skySign.material.opacity = fade;
      this.animated.skySign.visible = fade > 0.01;
    }

    // Riverboats & floating glowing paper lanterns
    for (const b of this.animated.boats) {
      b.mesh.position.z += b.dir * b.speed * dt;
      b.mesh.position.y = 0.06 + Math.sin(t * 2.0 + b.phase) * 0.07;
      b.mesh.rotation.z = Math.sin(t * 1.5 + b.phase) * 0.04;
      if (b.dir < 0 && b.mesh.position.z < b.zMin) b.mesh.position.z = b.zMax;
      if (b.dir > 0 && b.mesh.position.z > b.zMax) b.mesh.position.z = b.zMin;
    }

    for (const l of this.animated.lanterns) {
      l.mesh.position.z -= l.speed * dt;
      l.mesh.position.y = 0.05 + Math.sin(t * 1.9 + l.phase) * 0.05;
      l.mesh.rotation.y = Math.sin(t * 0.7 + l.phase) * 0.3;
      if (l.mesh.position.z < l.zMin) l.mesh.position.z = l.zMax;
    }

    // Soaring origami sunset birds
    for (const bird of this.animated.birds) {
      bird.angle += bird.speed * dt;
      bird.mesh.position.set(
        bird.cx + Math.cos(bird.angle) * bird.radius,
        bird.cy + Math.sin(t * 1.1 + bird.angle) * 1.2,
        bird.cz + Math.sin(bird.angle) * bird.radius
      );
      bird.mesh.rotation.y = -bird.angle;
      const flap = Math.sin(t * bird.flapSpeed + bird.angle) * 0.45;
      bird.mesh.userData.leftWing.rotation.z = flap;
      bird.mesh.userData.rightWing.rotation.z = -flap;
    }

    // Spinning Anime Skill Relics & Story Orb
    for (const item of this.animated.totems) {
      item.mesh.rotation.y = t * item.speed + item.phase;
      item.mesh.rotation.x = Math.sin(t * 0.7 + item.phase) * 0.25;
      item.mesh.position.y = item.baseY + Math.sin(t * 1.8 + item.phase) * 0.14;
      if (item.halo) item.halo.rotation.z = -t * 0.8 + item.phase;
    }

    // Monsoon Sky Observatory animation
    if (this.animated.cloudGroup) {
      this.animated.cloudGroup.rotation.y = t * 0.24;
      this.animated.cloudGroup.position.y = 5.9 + Math.sin(t * 1.2) * 0.18;
    }
    if (this.animated.rainDrops) {
      const pos = this.animated.rainDrops.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 4.2;
        if (y < 1.45) y = 5.6;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
    for (const b of this.animated.onionBars) {
      const h = 0.75 + (Math.sin(t * 1.7 + b.phase) * 0.5 + 0.5) * 1.85;
      b.mesh.scale.y = h;
      b.mesh.position.y = 1.44 + h / 2;
    }

    for (const g of this.animated.kioskGems) {
      g.mesh.rotation.y = t * 1.8 + g.phase;
      g.mesh.position.y = g.baseY + Math.sin(t * 2.2 + g.phase) * 0.16;
    }

    if (this.animated.lighthouseBeam) {
      this.animated.lighthouseBeam.rotation.y = t * 0.42;
    }

    // Swirling Sakura Cherry Blossom Petals blowing diagonally in the anime sunset breeze!
    if (this.animated.sakura) {
      const pos = this.animated.sakura.geometry.attributes.position;
      const speeds = this.animated.sakura.userData.speeds;
      for (let i = 0; i < pos.count; i++) {
        const sp = speeds[i];
        let x = pos.getX(i) + (Math.sin(t * 0.9 + i) * 0.7 + 0.9) * sp * dt;
        let y = pos.getY(i) - 1.15 * sp * dt;
        let z = pos.getZ(i) + Math.cos(t * 0.7 + i) * 0.5 * sp * dt;
        if (y < 0.4) { y = 21.5; x -= 16; }
        if (x > 55) x = -50;
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
    }

    if (this.animated.fireflies) {
      this.animated.fireflies.position.y = Math.sin(t * 0.6) * 0.45;
    }
  }
}
