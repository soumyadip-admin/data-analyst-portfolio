/**
 * Sunset Riverside City — Interactive 3D Portfolio World (Three.js)
 *
 * A real-world golden-hour riverside journey inspired by stylized architectural
 * exploration worlds. Visitors travel along a sunlit riverfront promenade, past
 * an About Me Story Pavilion, across a grand stone arch bridge of skills, into
 * the animated Monsoon to Plate Observatory, down an auto-generated Waterfront
 * Project Gallery (driven by data/projects.json + live GitHub API), and out to
 * a Sunset Lighthouse Pier.
 *
 * Supports smooth scroll/drag journey along a Catmull-Rom spline, Auto-Tour,
 * Free Explore (WASD + mouse look), raycast clicking on 3D landmarks/kiosks,
 * and dynamic world extension as new GitHub repositories are added.
 */
import * as THREE from "./vendor/three.module.min.js";

/* ----------------------------------------------------------- helper utils */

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
  let lineCount = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lineCount++;
      if (lineCount >= maxLines) {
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

/* ----------------------------------------------------------- custom shaders */

function createSunsetSky(sunDir) {
  const geo = new THREE.SphereGeometry(520, 40, 28);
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
        float h = clamp(dir.y, -0.1, 1.0);

        // Rich golden-hour sunset gradient matching stylized warm twilight
        vec3 colBelow   = vec3(0.86, 0.56, 0.49);
        vec3 colHorizon = vec3(0.98, 0.72, 0.52);
        vec3 colMid     = vec3(0.82, 0.47, 0.51);
        vec3 colUpper   = vec3(0.42, 0.38, 0.58);
        vec3 colZenith  = vec3(0.18, 0.21, 0.40);

        vec3 sky = mix(colBelow, colHorizon, smoothstep(-0.08, 0.02, h));
        sky = mix(sky, colMid,    smoothstep(0.02, 0.22, h));
        sky = mix(sky, colUpper,  smoothstep(0.22, 0.52, h));
        sky = mix(sky, colZenith, smoothstep(0.52, 0.92, h));

        // Warm sunset sun halo + crisp glowing solar disc
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += vec3(1.0, 0.68, 0.42) * pow(sunAmt, 5.0) * 0.45;
        sky += vec3(1.0, 0.86, 0.64) * pow(sunAmt, 42.0) * 0.75;
        float disc = smoothstep(0.9982, 0.9994, sunAmt);
        sky = mix(sky, vec3(1.0, 0.98, 0.90), disc);

        // Delicate early-evening stars high near zenith
        if (h > 0.34) {
          vec2 starUv = floor(dir.xz / (dir.y + 0.25) * 140.0);
          float s = hash(starUv);
          if (s > 0.9945) {
            float twinkle = 0.55 + 0.45 * sin(uTime * 2.2 + s * 200.0);
            float fade = smoothstep(0.34, 0.68, h) * (1.0 - pow(sunAmt, 2.0));
            sky += vec3(1.0, 0.95, 0.88) * fade * twinkle * 0.65;
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), material: mat };
}

function createSunsetWater(lengthZ, centerZ, sunDir) {
  const geo = new THREE.PlaneGeometry(520, lengthZ, 80, 120);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir.clone().normalize() },
      uFogColor: { value: new THREE.Color(0xdc9382) },
      uFogDensity: { value: 0.0044 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec3 pos = position;
        float w1 = sin(pos.x * 0.16 + uTime * 1.15) * 0.08;
        float w2 = cos(pos.z * 0.13 - uTime * 0.95) * 0.07;
        float w3 = sin((pos.x + pos.z) * 0.28 + uTime * 1.6) * 0.035;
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

        // Animated procedural surface normal for shimmering ripples
        float nx = cos(vWorldPos.x * 0.42 + uTime * 1.4) * 0.085
                 + sin(vWorldPos.z * 0.65 - uTime * 1.8) * 0.05;
        float nz = sin(vWorldPos.z * 0.36 - uTime * 1.1) * 0.085
                 + cos((vWorldPos.x - vWorldPos.z) * 0.55 + uTime * 1.5) * 0.045;
        vec3 normal = normalize(vec3(nx, 1.0, nz));

        // Base deep twilight river blue-teal + warm sky Fresnel reflection
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.8);
        vec3 deepCol    = vec3(0.20, 0.39, 0.55);
        vec3 shallowCol = vec3(0.28, 0.52, 0.66);
        vec3 skyReflect = vec3(0.95, 0.64, 0.54);

        vec3 col = mix(deepCol, shallowCol, clamp(vWave * 3.0 + 0.5, 0.0, 1.0));
        col = mix(col, skyReflect, clamp(fresnel * 0.82 + 0.14, 0.0, 0.92));

        // Warm golden sun shimmer path across the water
        vec3 reflDir = reflect(-normalize(uSunDir), normal);
        float specBroad = pow(max(dot(viewDir, reflDir), 0.0), 18.0);
        float specTight = pow(max(dot(viewDir, reflDir), 0.0), 140.0);
        col += vec3(1.0, 0.78, 0.52) * specBroad * 0.48;
        col += vec3(1.0, 0.96, 0.82) * specTight * 1.15;

        // Subtle warm foam glint right along stone embankments
        float edgeWest = 1.0 - smoothstep(0.0, 1.3, abs(vWorldPos.x - (-6.0)));
        float edgeEast = 1.0 - smoothstep(0.0, 1.3, abs(vWorldPos.x - 12.5));
        float shore = max(edgeWest * step(-96.0, vWorldPos.z) * step(vWorldPos.z, 26.0),
                          edgeEast * step(-320.0, vWorldPos.z) * step(vWorldPos.z, -76.0));
        col = mix(col, vec3(0.95, 0.86, 0.78), shore * 0.28);

        // Exponential fog matching Three.js scene fog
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

/* ----------------------------------------------------------- canvas signage */

function createFloatingSkyTitleTexture(topText, subText) {
  const c = document.createElement("canvas");
  c.width = 1280;
  c.height = 360;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);

  // Soft warm glow behind text
  const grad = ctx.createRadialGradient(640, 170, 20, 640, 170, 520);
  grad.addColorStop(0, "rgba(255, 224, 185, 0.22)");
  grad.addColorStop(1, "rgba(255, 224, 185, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Small eyebrow
  ctx.font = "600 28px 'Segoe UI', system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "rgba(255, 240, 222, 0.90)";
  ctx.shadowColor = "rgba(56, 30, 54, 0.55)";
  ctx.shadowBlur = 14;
  ctx.fillText("W E L C O M E   T O   M Y   W O R L D", 640, 74);

  // Main title
  ctx.font = "800 84px 'Segoe UI', system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#fff9f1";
  ctx.shadowColor = "rgba(44, 24, 48, 0.65)";
  ctx.shadowBlur = 24;
  ctx.fillText(topText, 640, 168);

  // Thin warm gold divider
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 211, 138, 0.85)";
  ctx.fillRect(490, 228, 300, 3);

  // Subtitle
  ctx.font = "500 32px 'Segoe UI', system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "rgba(255, 236, 214, 0.95)";
  ctx.shadowColor = "rgba(44, 24, 48, 0.55)";
  ctx.shadowBlur = 12;
  ctx.fillText(subText, 640, 278);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPlaqueTexture(kicker, title, body, accent = "#f5b86e") {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 600;
  const ctx = c.getContext("2d");

  // Warm parchment-twilight architectural board
  const bg = ctx.createLinearGradient(0, 0, 0, 600);
  bg.addColorStop(0, "#241d34");
  bg.addColorStop(1, "#181326");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 600);

  // Subtle gold inner border
  ctx.strokeStyle = "rgba(245, 198, 138, 0.45)";
  ctx.lineWidth = 6;
  roundRect(ctx, 22, 22, 856, 556, 22);
  ctx.stroke();

  // Accent bar
  ctx.fillStyle = accent;
  roundRect(ctx, 56, 56, 120, 8, 4);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.font = "700 24px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = accent;
  ctx.fillText(kicker.toUpperCase(), 56, 112);

  ctx.font = "800 50px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#fff5ea";
  wrapText(ctx, title, 56, 182, 788, 58, 2);

  ctx.font = "400 29px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#dfd2dc";
  wrapText(ctx, body, 56, 305, 788, 42, 5);

  // Footer CTA hint
  ctx.font = "700 24px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#f7c782";
  ctx.fillText("CLICK TO READ FULL STORY →", 56, 536);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createProjectPosterTexture(project, index) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 680;
  const ctx = c.getContext("2d");

  const palette = [
    ["#2a223d", "#181426", "#f4b266"],
    ["#232a3e", "#141929", "#7dd3fc"],
    ["#2f2238", "#1a1324", "#f59e8b"],
    ["#1f2d38", "#121c25", "#6ee7b7"],
  ];
  const [cTop, cBot, accent] = project.featured
    ? ["#332234", "#1b1222", "#fbbf24"]
    : palette[index % palette.length];

  function drawBase(img = null) {
    const bg = ctx.createLinearGradient(0, 0, 0, 680);
    bg.addColorStop(0, cTop);
    bg.addColorStop(1, cBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 680);

    // Top banner / screenshot area
    if (img) {
      ctx.save();
      roundRect(ctx, 34, 34, 956, 305, 18);
      ctx.clip();
      const ir = img.width / img.height;
      const tr = 956 / 305;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (ir > tr) {
        sw = img.height * tr;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / tr;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 34, 34, 956, 305);
      // Soft gradient fade into card
      const fade = ctx.createLinearGradient(0, 220, 0, 340);
      fade.addColorStop(0, "rgba(24,20,38,0)");
      fade.addColorStop(1, "rgba(24,20,38,0.88)");
      ctx.fillStyle = fade;
      ctx.fillRect(34, 220, 956, 125);
      ctx.restore();
    } else {
      // Decorative stylized sunset data waveform header
      ctx.save();
      roundRect(ctx, 34, 34, 956, 250, 18);
      ctx.clip();
      const hdr = ctx.createLinearGradient(34, 34, 990, 284);
      hdr.addColorStop(0, "rgba(255, 179, 128, 0.16)");
      hdr.addColorStop(1, "rgba(125, 211, 252, 0.10)");
      ctx.fillStyle = hdr;
      ctx.fillRect(34, 34, 956, 250);

      // Subtle data grid + stylized mini bar/line graphic unique per repo
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth = 2;
      for (let gx = 90; gx < 960; gx += 90) {
        ctx.beginPath();
        ctx.moveTo(gx, 54);
        ctx.lineTo(gx, 264);
        ctx.stroke();
      }
      const rand = seededRandom(index * 97 + 19);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.34;
      for (let b = 0; b < 14; b++) {
        const bh = 38 + rand() * 140;
        roundRect(ctx, 74 + b * 63, 254 - bh, 36, bh, 8);
        ctx.fill();
      }
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let b = 0; b < 14; b++) {
        const px = 92 + b * 63;
        const py = 210 - (25 + rand() * 125);
        if (b === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Outer frame accent
    ctx.strokeStyle = project.featured ? "rgba(251, 191, 36, 0.65)" : "rgba(255, 218, 178, 0.32)";
    ctx.lineWidth = 5;
    roundRect(ctx, 18, 18, 988, 644, 24);
    ctx.stroke();

    // Badges row
    const yText = img ? 388 : 340;
    let bx = 54;
    const drawBadge = (label, bgCol, textCol) => {
      ctx.font = "700 22px 'Segoe UI', system-ui, sans-serif";
      const tw = ctx.measureText(label).width + 32;
      ctx.fillStyle = bgCol;
      roundRect(ctx, bx, yText - 30, tw, 38, 19);
      ctx.fill();
      ctx.fillStyle = textCol;
      ctx.fillText(label, bx + 16, yText - 3);
      bx += tw + 14;
    };

    if (project.featured) drawBadge("★ FEATURED", "rgba(251,191,36,0.24)", "#fde68a");
    if (project.live) drawBadge("● LIVE APP", "rgba(52,211,153,0.24)", "#6ee7b7");
    if (project.language) drawBadge(project.language.toUpperCase(), "rgba(255,255,255,0.12)", "#f8e9dc");
    if (project.created) drawBadge(project.created.slice(0, 7), "rgba(255,255,255,0.08)", "#cbbec9");

    // Title
    ctx.font = "800 46px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#fff7ee";
    wrapText(ctx, project.title, 54, yText + 54, 916, 52, 1);

    // Description
    ctx.font = "400 27px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "#d9ccd8";
    const blurb = project.blurb || "Open-source data analytics repository on GitHub.";
    wrapText(ctx, blurb, 54, yText + 114, 916, 38, img ? 3 : 4);

    // Bottom prompt
    ctx.font = "700 24px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = accent;
    ctx.fillText(
      project.live ? "CLICK TO EXPLORE LIVE PROJECT & CODE →" : "CLICK TO INSPECT PROJECT & CODE →",
      54,
      628
    );
  }

  drawBase(null);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // Progressively load live project screenshot when present
  if (project.image) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      drawBase(img);
      tex.needsUpdate = true;
    };
    img.src = project.image;
  }

  return tex;
}

/* ----------------------------------------------------------- 3D builders */

/**
 * Builds a true recessed multi-arch stone bridge using ExtrudeGeometry.
 * Spans along the X axis, centered on X=0 locally, deck top at deckY.
 */
function buildStoneArchBridge({
  spanLength,
  deckWidth,
  deckHeight,
  archCount,
  stoneMat,
  trimMat,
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

  // Carve smooth semicircular arches cleanly out of the stone body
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

  // Subtle top roadway slab & warm terracotta paving
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(spanLength + 0.4, 0.24, deckWidth + 0.45),
    trimMat
  );
  road.position.y = deckHeight + 0.1;
  road.receiveShadow = true;
  road.castShadow = true;
  group.add(road);

  // Side stone parapets
  const parapetH = 0.95;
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

    // Pedestal piers & glowing lamps at arch divisions
    if (withLamps) {
      for (let i = 0; i <= archCount; i++) {
        const px = -usable / 2 + cellW * i;
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.35, 0.95),
          stoneMat
        );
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

function buildStreetLamp(ironMat, glowMat, height = 4.6) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.65, 8), ironMat);
  base.position.y = 0.32;
  base.castShadow = true;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, height, 8), ironMat);
  pole.position.y = height / 2 + 0.3;
  pole.castShadow = true;
  g.add(pole);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.12, 0.22, 8), ironMat);
  collar.position.y = height + 0.32;
  g.add(collar);

  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), glowMat);
  bulb.position.y = height + 0.62;
  g.add(bulb);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 8), ironMat);
  cap.position.y = height + 0.95;
  g.add(cap);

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

function buildStylizedTree(trunkMat, foliageMats, scale = 1, rand = Math.random) {
  const g = new THREE.Group();
  const trunkH = 2.2 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, trunkH, 7),
    trunkMat
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.position.y = trunkH + 0.8 * scale;
  const clusters = [
    [0, 0.4, 0, 1.35],
    [0.7, -0.1, 0.45, 0.95],
    [-0.68, -0.05, 0.35, 0.92],
    [0.1, -0.15, -0.68, 0.96],
    [0.15, 1.05, 0.05, 0.88],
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

function buildCityBuilding(w, h, d, wallMat, roofMat, winGlowMat, winDarkMat, rand) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Architectural cornice
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.35, d + 0.35), roofMat);
  cornice.position.y = h + 0.15;
  g.add(cornice);

  // Pitched or mansard roof
  const roofH = 1.6 + rand() * 2.2;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.72, roofH, 4),
    roofMat
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.position.y = h + roofH / 2 + 0.25;
  roof.castShadow = true;
  g.add(roof);

  // Warm softly lit evening windows on the river-facing front (+X and -X sides)
  const floors = Math.max(2, Math.floor(h / 3.1));
  const cols = Math.max(2, Math.floor(d / 2.6));
  const winGeo = new THREE.PlaneGeometry(0.95, 1.45);
  for (let fl = 1; fl < floors; fl++) {
    for (let c = 0; c < cols; c++) {
      const lit = rand() > 0.44;
      const zPos = -d / 2 + ((c + 0.5) / cols) * d;
      const yPos = fl * (h / floors) - 0.3;
      for (const side of [-1, 1]) {
        const win = new THREE.Mesh(winGeo, lit ? winGlowMat : winDarkMat);
        win.position.set(side * (w / 2 + 0.04), yPos, zPos);
        win.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        g.add(win);
      }
    }
  }
  return g;
}

/**
 * Iconic stylized iron lattice landmark tower inspired by Joshua's World's
 * horizon silhouette — warm bronze-rose twilight steel silhouetted against sun.
 */
function buildLatticeTower(ironMat, glowMat) {
  const g = new THREE.Group();
  const tiers = [
    { y0: 0, y1: 12, r0: 8.5, r1: 5.2 },
    { y0: 12, y1: 25, r0: 5.0, r1: 2.7 },
    { y0: 25, y1: 42, r0: 2.5, r1: 0.7 },
  ];

  // Four tapered legs + horizontal observation decks + cross braces
  tiers.forEach(({ y0, y1, r0, r1 }) => {
    const h = y1 - y0;
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const x0 = Math.cos(ang) * r0;
      const z0 = Math.sin(ang) * r0;
      const x1 = Math.cos(ang) * r1;
      const z1 = Math.sin(ang) * r1;
      const p0 = new THREE.Vector3(x0, y0, z0);
      const p1 = new THREE.Vector3(x1, y1, z1);
      const dist = p0.distanceTo(p1);
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.46, dist, 6),
        ironMat
      );
      leg.position.copy(p0).lerp(p1, 0.5);
      leg.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        p1.clone().sub(p0).normalize()
      );
      leg.castShadow = true;
      g.add(leg);
    }

    // Observation deck ring
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(r1 * 1.65, 0.9, r1 * 1.65),
      ironMat
    );
    deck.position.y = y1;
    g.add(deck);

    // Mid-level horizontal ring
    const rMid = (r0 + r1) * 0.5;
    const mid = new THREE.Mesh(
      new THREE.BoxGeometry(rMid * 1.5, 0.45, rMid * 1.5),
      ironMat
    );
    mid.position.y = (y0 + y1) * 0.5;
    g.add(mid);
  });

  // Base decorative arch frame
  const archRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.42, 8, 20, Math.PI),
    ironMat
  );
  archRing.position.set(0, 2.2, 5.5);
  g.add(archRing);
  const archRing2 = archRing.clone();
  archRing2.position.set(0, 2.2, -5.5);
  g.add(archRing2);

  // Glowing spire lantern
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

  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), glowMat);
  lantern.position.set(0, 0.95, 1.65);
  g.add(lantern);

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
    this.milestones = data.milestones || [];
    this.skills = data.skills || [];
    this.cb = callbacks;

    this.clickables = [];
    this.animated = {
      trees: [],
      boats: [],
      birds: [],
      totems: [],
      kioskGems: [],
      rainDrops: null,
      onionBars: [],
      lighthouseBeam: null,
      skySign: null,
      dust: null,
      cloudGroup: null,
    };

    // Camera journey state
    this.progress = 0;          // smoothed 0..1 along spline
    this.targetProgress = 0;    // desired 0..1
    this.autoTour = false;
    this.freeMode = false;
    this.activeZoneId = "welcome";
    this.hoveredHit = null;

    // Mouse parallax & drag
    this.pointer = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);
    this.dragging = false;
    this.dragMoved = false;
    this.dragStart = { x: 0, y: 0 };

    // Free explore state
    this.freeYaw = 0;
    this.freePitch = -0.05;
    this.keys = new Set();

    // Dynamic world length based on number of auto-updated GitHub projects
    this.galleryStartZ = -152;
    this.kioskSpacing = 9.2;
    const count = Math.max(this.projects.length, 3);
    this.galleryEndZ = this.galleryStartZ - (count - 1) * this.kioskSpacing;
    this.pierStartZ = this.galleryEndZ - 14;
    this.lighthouseZ = this.pierStartZ - 36;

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
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xdc9382, 0.0044);

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.2, 650);
    this.raycaster = new THREE.Raycaster();

    // Sun direction — low golden hour sun glowing just past the right horizon
    this.sunDir = new THREE.Vector3(0.24, 0.115, -0.96).normalize();

    // Sky dome
    this.sky = createSunsetSky(this.sunDir);
    this.scene.add(this.sky.mesh);

    // Warm golden directional sunlight with soft shadows
    this.sunLight = new THREE.DirectionalLight(0xffd09c, 2.25);
    this.sunLight.position.set(70, 56, -150);
    this.sunLight.target.position.set(0, 2, -100);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 155;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight, this.sunLight.target);

    // Luminous twilight hemisphere fill so shadows glow warm lavender-indigo
    this.hemiLight = new THREE.HemisphereLight(0xf6b9a5, 0x453b68, 1.15);
    this.scene.add(this.hemiLight);

    // Subtle cool counter-fill from opposite side so architecture keeps clean facets
    const fillLight = new THREE.DirectionalLight(0x9ca6e8, 0.55);
    fillLight.position.set(-60, 35, 80);
    this.scene.add(fillLight);

    // Shared art-directed Sunset Riverside material palette
    this.mats = {
      stoneLight: new THREE.MeshStandardMaterial({ color: 0xbbb2cb, roughness: 0.82, metalness: 0.05 }),
      stoneWarm:  new THREE.MeshStandardMaterial({ color: 0xd9a896, roughness: 0.84, metalness: 0.04 }),
      terracotta: new THREE.MeshStandardMaterial({ color: 0xcf7b6e, roughness: 0.85, metalness: 0.05 }),
      paving:     new THREE.MeshStandardMaterial({ color: 0xc98b7c, roughness: 0.88, metalness: 0.03 }),
      creamWall:  new THREE.MeshStandardMaterial({ color: 0xe6c1a8, roughness: 0.85 }),
      roseWall:   new THREE.MeshStandardMaterial({ color: 0xd98f88, roughness: 0.85 }),
      ochreWall:  new THREE.MeshStandardMaterial({ color: 0xdca57c, roughness: 0.85 }),
      plumRoof:   new THREE.MeshStandardMaterial({ color: 0x5c4b6e, roughness: 0.78 }),
      slateRoof:  new THREE.MeshStandardMaterial({ color: 0x45496b, roughness: 0.75 }),
      wood:       new THREE.MeshStandardMaterial({ color: 0x6b473a, roughness: 0.88 }),
      pierWood:   new THREE.MeshStandardMaterial({ color: 0x7e5440, roughness: 0.90 }),
      darkIron:   new THREE.MeshStandardMaterial({ color: 0x3b334a, roughness: 0.48, metalness: 0.45 }),
      towerIron:  new THREE.MeshStandardMaterial({ color: 0x6e4e58, roughness: 0.55, metalness: 0.42 }),
      brass:      new THREE.MeshStandardMaterial({ color: 0xe3b166, roughness: 0.35, metalness: 0.65 }),
      lampGlow:   new THREE.MeshBasicMaterial({ color: 0xfff0be }),
      winGlow:    new THREE.MeshBasicMaterial({ color: 0xffd592 }),
      winDark:    new THREE.MeshStandardMaterial({ color: 0x433b59, roughness: 0.35, metalness: 0.2 }),
      trunk:      new THREE.MeshStandardMaterial({ color: 0x6b4d42, roughness: 0.9 }),
      foliage: [
        new THREE.MeshStandardMaterial({ color: 0x6f8c64, roughness: 0.84, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x899f62, roughness: 0.84, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x5c7c66, roughness: 0.84, flatShading: true }),
      ],
      sail:       new THREE.MeshStandardMaterial({ color: 0xf4dec9, roughness: 0.85, side: THREE.DoubleSide }),
      glass:      new THREE.MeshStandardMaterial({
        color: 0xffe4c4, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.26,
      }),
      cloud:      new THREE.MeshStandardMaterial({
        color: 0xffdfd2,
        emissive: 0xd98a7c,
        emissiveIntensity: 0.48,
        roughness: 0.92,
        flatShading: true,
      }),
      bird:       new THREE.MeshBasicMaterial({ color: 0xfff3e4, side: THREE.DoubleSide }),
      hillFar:    new THREE.MeshStandardMaterial({ color: 0x8b6276, roughness: 0.95, flatShading: true }),
    };
  }

  _buildWorld() {
    const rand = seededRandom(42);
    const totalLen = Math.abs(this.lighthouseZ) + 260;
    const centerZ = (90 + (this.lighthouseZ - 150)) / 2;

    // 1. Animated Sunset River
    this.water = createSunsetWater(totalLen, centerZ, this.sunDir);
    this.scene.add(this.water.mesh);

    // 2. Soft low-poly sunset clouds drifting across the sky
    this._buildSkyClouds(rand);

    // 3. Distant horizon hills & silhouettes
    this._buildDistantLandscape(rand);

    // 4. West Bank Promenade (Zones 0 & 1) + Waterfront Townhouses + Iconic Foreground Viaduct Bridge
    this._buildWestPromenadeAndCity(rand);

    // 5. Zone 0 Floating Sky Monument ("Welcome to My World")
    this._buildArrivalSkySign();

    // 6. Zone 1 Story Pavilion (About Me + Five Years on the Phones + Google Data Analytics)
    this._buildAboutStoryPavilion();

    // 7. Zone 2 Grand Crossing Stone Arch Bridge (Toolkit & Craft Skill Totems)
    this._buildCrossingSkillBridge();

    // 8. East Bank Grand Plaza & Zone 3 Monsoon Observatory Rotunda (Monsoon to Plate!)
    this._buildEastBankAndMonsoonPavilion(rand);

    // 9. Zone 4 Waterfront Project Gallery (Dynamically built from GitHub repos!)
    this._buildWaterfrontProjectGallery(rand);

    // 10. Zone 5 Sunset Lighthouse Pier ("Let's Connect")
    this._buildSunsetLighthousePier(rand);

    // 11. Living Details: riverboats, soaring birds, warm golden floating dust motes
    this._buildLivingDetails(rand);
  }

  _buildSkyClouds(rand) {
    const cloudSpecs = [
      [-65, 42, -95, 1.5],
      [48, 38, -140, 1.9],
      [-35, 48, -210, 2.2],
      [88, 44, -260, 1.8],
      [-95, 52, -310, 2.4],
      [25, 36, -65, 1.2],
      [110, 50, -180, 2.0],
    ];
    for (const [cx, cy, cz, sc] of cloudSpecs) {
      const g = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const puff = new THREE.Mesh(
          new THREE.IcosahedronGeometry((3.2 + rand() * 3.0) * sc, 1),
          this.mats.cloud
        );
        puff.scale.set(1.5, 0.55, 0.9);
        puff.position.set((i - 2) * 3.4 * sc, (rand() - 0.5) * 1.4 * sc, (rand() - 0.5) * 2.5 * sc);
        g.add(puff);
      }
      g.position.set(cx, cy, cz);
      this.scene.add(g);
    }
  }

  _buildDistantLandscape(rand) {
    // Low dreamy hills framing the left & far sunset horizon
    const hillCoords = [
      [-130, -80, 58, 22],
      [-145, -180, 74, 28],
      [-120, this.lighthouseZ - 40, 82, 26],
      [145, -110, 68, 24],
      [155, -220, 78, 30],
      [130, this.lighthouseZ - 60, 90, 25],
    ];
    for (const [hx, hz, hr, hh] of hillCoords) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 7), this.mats.hillFar);
      hill.position.set(hx, hh * 0.35 - 1.5, hz);
      hill.rotation.y = rand() * Math.PI;
      this.scene.add(hill);
    }

    // Iconic Lattice Landmark Tower rising prominently on the right horizon (signature reference silhouette!)
    const tower = buildLatticeTower(this.mats.towerIron, this.mats.lampGlow);
    tower.position.set(22, 1.8, -50);
    tower.scale.setScalar(1.08);
    tower.rotation.y = 0.28;
    this.scene.add(tower);

    // Small island plinth beneath the Lattice Tower & warm sunset waterfront blocks set back cleanly
    const eastIsle = new THREE.Mesh(new THREE.BoxGeometry(58, 3.2, 64), this.mats.stoneWarm);
    eastIsle.position.set(44, 0.4, -40);
    eastIsle.receiveShadow = true;
    this.scene.add(eastIsle);

    const wallChoices = [this.mats.creamWall, this.mats.roseWall, this.mats.ochreWall];
    const roofChoices = [this.mats.plumRoof, this.mats.slateRoof];
    for (let i = 0; i < 7; i++) {
      const bw = 6 + rand() * 4.5;
      const bh = 6 + rand() * 7.5;
      const bd = 6 + rand() * 4.5;
      const b = buildCityBuilding(
        bw, bh, bd,
        wallChoices[i % wallChoices.length],
        roofChoices[i % roofChoices.length],
        this.mats.winGlow,
        this.mats.winDark,
        rand
      );
      b.position.set(34 + (i % 3) * 10 + rand() * 2, 2.0, -16 - i * 7.2);
      this.scene.add(b);
    }
  }

  _buildWestPromenadeAndCity(rand) {
    // Main West Bank sandstone embankment (z: +26 down to -98, x: -46 to -6)
    const quayLen = 124;
    const quayCenterZ = -36;
    const quay = new THREE.Mesh(
      new THREE.BoxGeometry(40, 3.4, quayLen),
      this.mats.stoneLight
    );
    quay.position.set(-26, 0.7, quayCenterZ);
    quay.receiveShadow = true;
    this.scene.add(quay);

    // Warm terracotta promenade walkway surface
    const walkway = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.2, quayLen - 1),
      this.mats.paving
    );
    walkway.position.set(-16.2, 2.42, quayCenterZ);
    walkway.receiveShadow = true;
    this.scene.add(walkway);

    // Coping stone trim along the water edge
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.36, quayLen),
      this.mats.stoneWarm
    );
    curb.position.set(-6.45, 2.52, quayCenterZ);
    curb.castShadow = true;
    curb.receiveShadow = true;
    this.scene.add(curb);

    // Iconic Foreground Stone Arch Bridge spanning the river at z = -22
    // High & wide arches so the camera glides dramatically alongside/under it!
    const arrivalBridge = buildStoneArchBridge({
      spanLength: 34,
      deckWidth: 5.4,
      deckHeight: 7.4,
      archCount: 3,
      stoneMat: this.mats.stoneLight,
      trimMat: this.mats.stoneWarm,
      lampGlowMat: this.mats.lampGlow,
      darkIronMat: this.mats.darkIron,
      withLamps: true,
    });
    arrivalBridge.position.set(8, 0, -22);
    this.scene.add(arrivalBridge);

    // Decorative curved stone viaduct backdrop behind West Promenade (signature visual rhythm!)
    const sideViaduct = buildStoneArchBridge({
      spanLength: 48,
      deckWidth: 4.0,
      deckHeight: 6.4,
      archCount: 5,
      stoneMat: this.mats.stoneLight,
      trimMat: this.mats.stoneWarm,
      lampGlowMat: this.mats.lampGlow,
      darkIronMat: this.mats.darkIron,
      withLamps: false,
    });
    sideViaduct.rotation.y = Math.PI / 2;
    sideViaduct.position.set(-27.5, 2.3, -10);
    this.scene.add(sideViaduct);

    // Rhythmic row of glowing streetlamps, wooden benches & trees along West Promenade
    for (let z = 18; z >= -82; z -= 12) {
      // Leave clean opening near crossing bridge approach
      if (z < -84) continue;
      const lamp = buildStreetLamp(this.mats.darkIron, this.mats.lampGlow, 4.3);
      lamp.position.set(-7.6, 2.5, z);
      this.scene.add(lamp);

      // Wooden park benches facing the shimmering river
      if (z > -78) {
        const bench = buildParkBench(this.mats.wood, this.mats.darkIron);
        bench.position.set(-8.6, 2.5, z - 6);
        bench.rotation.y = Math.PI / 2;
        this.scene.add(bench);
      }

      // Lush low-poly trees along promenade (leaving open plaza for Story Pavilion z:-45..-66)
      if (z > -40 || z < -68) {
        const tree = buildStylizedTree(this.mats.trunk, this.mats.foliage, 0.92 + rand() * 0.3, rand);
        tree.position.set(-14.6 + (rand() - 0.5) * 1.4, 2.5, z - 2);
        this.scene.add(tree);
        this.animated.trees.push(tree);
      }
    }

    // Warm sunset riverside townhouses framing the West skyline
    const wallChoices = [this.mats.roseWall, this.mats.creamWall, this.mats.ochreWall];
    const roofChoices = [this.mats.plumRoof, this.mats.slateRoof];
    let idx = 0;
    for (let z = 16; z >= -86; z -= 10.5) {
      if (z <= -44 && z >= -68) {
        // Set townhouses slightly further back behind the Story Pavilion plaza
        const b = buildCityBuilding(
          8.5, 11 + rand() * 5, 8.6,
          wallChoices[idx % 3], roofChoices[idx % 2],
          this.mats.winGlow, this.mats.winDark, rand
        );
        b.position.set(-37.5, 2.4, z);
        this.scene.add(b);
      } else {
        const b = buildCityBuilding(
          8.5 + rand() * 3, 9 + rand() * 9, 8.8,
          wallChoices[idx % 3], roofChoices[idx % 2],
          this.mats.winGlow, this.mats.winDark, rand
        );
        b.position.set(-32.5, 2.4, z);
        this.scene.add(b);
      }
      idx++;
    }
  }

  _buildArrivalSkySign() {
    const tex = createFloatingSkyTitleTexture(
      "SOUMYADIP SARKAR",
      "DATA ANALYST  ·  KOLKATA, INDIA"
    );
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 4.9), mat);
    plane.position.set(1.5, 12.2, -17.5);
    plane.rotation.y = 0.24;
    this.scene.add(plane);
    this.animated.skySign = plane;
  }

  _buildAboutStoryPavilion() {
    const px = -22.5;
    const pz = -56;
    const g = new THREE.Group();
    g.position.set(px, 2.5, pz);

    // Stepped circular sandstone terrace
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.8, 0.35, 24), this.mats.stoneWarm);
    step1.position.y = 0.17;
    step1.receiveShadow = true;
    g.add(step1);

    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 0.35, 24), this.mats.stoneLight);
    step2.position.y = 0.52;
    step2.receiveShadow = true;
    g.add(step2);

    // Open-air colonnade gazebo (6 slender sandstone columns + warm dome ring)
    const colR = 5.4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.6, 10), this.mats.creamWall);
      col.position.set(Math.cos(a) * colR, 2.95, Math.sin(a) * colR);
      col.castShadow = true;
      g.add(col);
    }

    const ring = new THREE.Mesh(new THREE.TorusGeometry(colR, 0.32, 8, 28), this.mats.stoneWarm);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 5.35;
    ring.castShadow = true;
    g.add(ring);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(colR, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
      this.mats.terracotta
    );
    dome.position.y = 5.25;
    dome.castShadow = true;
    g.add(dome);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), this.mats.lampGlow);
    finial.position.y = 7.95;
    g.add(finial);

    // Warm golden ambient glow inside pavilion
    const glow = new THREE.PointLight(0xffbe7b, 2.0, 22, 1.4);
    glow.position.set(0, 4.2, 0);
    g.add(glow);

    // Two clickable Story Monuments flanking the pavilion toward the promenade
    const mData = this.milestones.length >= 2 ? this.milestones : [
      { id: "phones", era: "2019 — 2024 · Origin", title: "Five years on the phones", body: "Alorica & Teleperformance — real customer clarity." },
      { id: "pivot", era: "Nov 2025 · The Turn", title: "Google Data Analytics", body: "Certified, then immediately built live systems." },
    ];

    const monumentOffsets = [
      { x: 5.2, z: 5.8, rotY: 1.15, accent: "#f6b76b", item: mData[0] },
      { x: 5.2, z: -5.8, rotY: 1.85, accent: "#7dd3fc", item: mData[1] },
    ];

    monumentOffsets.forEach((cfg) => {
      const stand = new THREE.Group();
      stand.position.set(cfg.x, 0, cfg.z);
      stand.rotation.y = cfg.rotY;

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.85, 0.9), this.mats.stoneWarm);
      plinth.position.y = 0.42;
      plinth.castShadow = true;
      stand.add(plinth);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.75, 0.24), this.mats.darkIron);
      frame.position.y = 2.25;
      frame.castShadow = true;
      stand.add(frame);

      const tex = createPlaqueTexture(cfg.item.era, cfg.item.title, cfg.item.body, cfg.accent);
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(3.85, 2.52),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      board.position.set(0, 2.25, 0.14);
      stand.add(board);

      this._registerClickable(board, {
        kind: "milestone",
        data: cfg.item,
        focusProgress: 0.21,
        highlightMesh: frame,
      });
      this._registerClickable(frame, {
        kind: "milestone",
        data: cfg.item,
        focusProgress: 0.21,
        highlightMesh: frame,
      });

      g.add(stand);
    });

    // Make the central Story Pavilion itself clickable for full About Me sheet
    const centerPlaque = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.3, 1.5, 8),
      this.mats.brass
    );
    centerPlaque.position.y = 1.45;
    centerPlaque.castShadow = true;
    g.add(centerPlaque);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), this.mats.lampGlow);
    orb.position.y = 2.95;
    g.add(orb);
    this.animated.totems.push({ mesh: orb, baseY: 2.95, speed: 1.2, phase: 0 });

    this._registerClickable(centerPlaque, {
      kind: "about",
      data: { title: "About Soumyadip Sarkar" },
      focusProgress: 0.21,
      highlightMesh: centerPlaque,
    });
    this._registerClickable(orb, {
      kind: "about",
      data: { title: "About Soumyadip Sarkar" },
      focusProgress: 0.21,
      highlightMesh: centerPlaque,
    });

    this.scene.add(g);
  }

  _buildCrossingSkillBridge() {
    // Grand 3-arch stone bridge spanning river from West Bank (x=-6) to East Bank (x=+12.5)
    const bridgeZ = -92;
    const bridge = buildStoneArchBridge({
      spanLength: 23,
      deckWidth: 10.6,
      deckHeight: 2.5,
      archCount: 3,
      stoneMat: this.mats.stoneLight,
      trimMat: this.mats.stoneWarm,
      lampGlowMat: this.mats.lampGlow,
      darkIronMat: this.mats.darkIron,
      withLamps: false,
    });
    bridge.position.set(3.2, 0, bridgeZ);
    this.scene.add(bridge);

    // 4 Sculpted Glowing 3D Skill Totems lining the bridge parapets
    const skillColors = [0xf5b86e, 0x7dd3fc, 0xf59e8b, 0x6ee7b7];
    const totemPositions = [
      { x: -1.8, z: bridgeZ - 4.7 },
      { x: -1.8, z: bridgeZ + 4.7 },
      { x: 7.4,  z: bridgeZ - 4.7 },
      { x: 7.4,  z: bridgeZ + 4.7 },
    ];

    totemPositions.forEach((pos, idx) => {
      const skill = this.skills[idx] || {
        title: ["Python & SQL", "R & Statistics", "Tableau, Power BI & Excel", "Automation & Pipelines"][idx],
        summary: "Core data analytics & engineering capability.",
      };
      const tg = new THREE.Group();
      tg.position.set(pos.x, 3.45, pos.z);

      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 1.15), this.mats.stoneWarm);
      ped.position.y = 0.65;
      ped.castShadow = true;
      tg.add(ped);

      const mat = new THREE.MeshStandardMaterial({
        color: skillColors[idx],
        emissive: skillColors[idx],
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.45,
        flatShading: true,
      });

      let icon;
      if (idx === 0) {
        icon = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), mat);
      } else if (idx === 1) {
        icon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 0), mat);
      } else if (idx === 2) {
        icon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), mat);
      } else {
        icon = new THREE.Mesh(new THREE.TorusKnotGeometry(0.5, 0.16, 40, 8), mat);
      }
      icon.position.y = 2.25;
      icon.castShadow = true;
      tg.add(icon);

      // Orbiting brass halo
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 6, 24), this.mats.brass);
      halo.position.y = 2.25;
      halo.rotation.x = Math.PI / 3;
      tg.add(halo);

      this.animated.totems.push({ mesh: icon, halo, baseY: 2.25, speed: 0.9 + idx * 0.2, phase: idx * 1.4 });
      this._registerClickable(icon, {
        kind: "skill",
        data: skill,
        focusProgress: 0.36,
        highlightMesh: ped,
      });
      this._registerClickable(ped, {
        kind: "skill",
        data: skill,
        focusProgress: 0.36,
        highlightMesh: ped,
      });

      this.scene.add(tg);
    });
  }

  _buildEastBankAndMonsoonPavilion(rand) {
    // Continuous East Bank embankment from z = -76 down to pierStartZ + 4
    const eastStart = -76;
    const eastEnd = this.pierStartZ + 4;
    const eastLen = Math.abs(eastEnd - eastStart);
    const eastCenterZ = (eastStart + eastEnd) / 2;

    const quay = new THREE.Mesh(
      new THREE.BoxGeometry(48, 3.4, eastLen),
      this.mats.stoneLight
    );
    quay.position.set(36.5, 0.7, eastCenterZ);
    quay.receiveShadow = true;
    this.scene.add(quay);

    // Warm sunlit riverside walkway
    const walkway = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.2, eastLen - 1),
      this.mats.paving
    );
    walkway.position.set(24.8, 2.42, eastCenterZ);
    walkway.receiveShadow = true;
    this.scene.add(walkway);

    // Waterfront curb
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.36, eastLen),
      this.mats.stoneWarm
    );
    curb.position.set(12.95, 2.52, eastCenterZ);
    curb.castShadow = true;
    curb.receiveShadow = true;
    this.scene.add(curb);

    // --- ZONE 3: MONSOON OBSERVATORY ROTUNDA (x = +31, z = -124) ---
    const mx = 31;
    const mz = -124;
    const rotunda = new THREE.Group();
    rotunda.position.set(mx, 2.5, mz);

    // Stepped circular sandstone amphitheater
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 11.2, 0.45, 32), this.mats.stoneWarm);
    base1.position.y = 0.22;
    base1.receiveShadow = true;
    rotunda.add(base1);

    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.0, 0.45, 32), this.mats.stoneLight);
    base2.position.y = 0.65;
    base2.receiveShadow = true;
    rotunda.add(base2);

    // 8 slender brass-capped pillars around the observatory
    const rad = 7.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 6.2, 10), this.mats.creamWall);
      col.position.set(Math.cos(a) * rad, 3.9, Math.sin(a) * rad);
      col.castShadow = true;
      rotunda.add(col);
    }

    // Translucent glass-and-brass observatory dome frame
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

    // Brass ribs over glass dome
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.06, 0.09, 6, 28, Math.PI), this.mats.brass);
      rib.rotation.y = (i * Math.PI) / 4;
      rib.position.y = 7.0;
      rotunda.add(rib);
    }

    // --- LIVE 3D MONSOON TO PLATE SCULPTURE INSIDE THE ROTUNDA ---
    // 1. Stylized sculpted rain cloud floating inside dome
    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(0, 5.85, 0);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x6f7ba8,
      emissive: 0x2a3356,
      emissiveIntensity: 0.4,
      roughness: 0.78,
      flatShading: true,
    });
    const puffs = [
      [0, 0.2, 0, 1.55],
      [-1.35, -0.1, 0.35, 1.15],
      [1.3, -0.05, -0.25, 1.2],
      [0.35, 0.55, 0.75, 1.05],
      [-0.55, 0.35, -0.8, 1.0],
    ];
    puffs.forEach(([x, y, z, r]) => {
      const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
      p.position.set(x, y, z);
      cloudGroup.add(p);
    });
    rotunda.add(cloudGroup);
    this.animated.cloudGroup = cloudGroup;

    // 2. Shimmering falling monsoon raindrops inside the pavilion
    const dropCount = 90;
    const dropPositions = new Float32Array(dropCount * 3);
    for (let i = 0; i < dropCount; i++) {
      const ang = rand() * Math.PI * 2;
      const rr = rand() * 2.4;
      dropPositions[i * 3] = Math.cos(ang) * rr;
      dropPositions[i * 3 + 1] = 1.6 + rand() * 4.1;
      dropPositions[i * 3 + 2] = Math.sin(ang) * rr;
    }
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute("position", new THREE.BufferAttribute(dropPositions, 3));
    const dropMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.16,
      transparent: true,
      opacity: 0.85,
    });
    const rainDrops = new THREE.Points(dropGeo, dropMat);
    rotunda.add(rainDrops);
    this.animated.rainDrops = rainDrops;

    // 3. Circular animated 3D Data Wave Bars (representing 61/63 Indian onion markets!)
    const barCount = 16;
    const barMat = new THREE.MeshStandardMaterial({
      color: 0xf59e56,
      emissive: 0xd96b27,
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.25,
    });
    const centerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.55, 24), this.mats.darkIron);
    centerPlinth.position.y = 1.15;
    rotunda.add(centerPlinth);

    for (let i = 0; i < barCount; i++) {
      const a = (i / barCount) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.42), barMat);
      bar.position.set(Math.cos(a) * 2.35, 1.9, Math.sin(a) * 2.35);
      bar.castShadow = true;
      rotunda.add(bar);
      this.animated.onionBars.push({ mesh: bar, phase: (i / barCount) * Math.PI * 2 });
    }

    // Warm observatory interior point light
    const obsLight = new THREE.PointLight(0xffb56b, 2.8, 28, 1.3);
    obsLight.position.set(0, 4.4, 0);
    rotunda.add(obsLight);

    // Clickable Monsoon flagship info pedestal right in front of the rotunda
    const flagship = this.projects.find((p) => p.name === "monsoon-to-plate") || this.projects[0];
    const flagFrame = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.45, 0.26), this.mats.brass);
    flagFrame.position.set(-7.6, 2.75, 4.4);
    flagFrame.rotation.y = -0.82;
    flagFrame.castShadow = true;
    rotunda.add(flagFrame);

    const flagTex = flagship
      ? createProjectPosterTexture({ ...flagship, featured: true }, 0)
      : createPlaqueTexture(
          "Flagship Project",
          "Monsoon to Plate",
          "62 years of ERA5 rainfall joined to 216,151 Indian WFP food prices.",
          "#fbbf24"
        );
    const flagScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(4.92, 3.22),
      new THREE.MeshBasicMaterial({ map: flagTex })
    );
    flagScreen.position.set(0, 0, 0.15);
    flagFrame.add(flagScreen);

    if (flagship) {
      this._registerClickable(flagScreen, {
        kind: "project",
        data: flagship,
        focusProgress: 0.52,
        highlightMesh: flagFrame,
      });
      this._registerClickable(centerPlinth, {
        kind: "project",
        data: flagship,
        focusProgress: 0.52,
        highlightMesh: flagFrame,
      });
    }

    this.scene.add(rotunda);

    // Decorative backdrop buildings along the East Bank behind the rotunda & gallery
    const wallChoices = [this.mats.creamWall, this.mats.roseWall, this.mats.ochreWall];
    const roofChoices = [this.mats.plumRoof, this.mats.slateRoof];
    let idx = 0;
    for (let z = -86; z >= this.pierStartZ + 12; z -= 15) {
      const b = buildCityBuilding(
        10 + rand() * 4, 10 + rand() * 10, 10,
        wallChoices[idx % 3], roofChoices[idx % 2],
        this.mats.winGlow, this.mats.winDark, rand
      );
      b.position.set(49 + rand() * 4, 2.4, z);
      this.scene.add(b);
      idx++;
    }
  }

  _buildWaterfrontProjectGallery(rand) {
    this.projectKiosks = [];

    // Promenade streetlamps, benches & swaying trees along the river edge of the gallery
    // Kept cleanly clear of Monsoon Observatory (z > -136) and the Sunset Pier end (z < galleryEndZ + 4)
    for (let z = -138; z >= this.galleryEndZ + 6; z -= 14) {
      const lamp = buildStreetLamp(this.mats.darkIron, this.mats.lampGlow, 4.4);
      lamp.position.set(13.4, 2.5, z);
      this.scene.add(lamp);

      const bench = buildParkBench(this.mats.wood, this.mats.darkIron);
      bench.position.set(14.3, 2.5, z - 7);
      bench.rotation.y = -Math.PI / 2;
      this.scene.add(bench);

      const tree = buildStylizedTree(this.mats.trunk, this.mats.foliage, 0.9 + rand() * 0.25, rand);
      tree.position.set(34.5 + (rand() - 0.5) * 3, 2.5, z);
      this.scene.add(tree);
      this.animated.trees.push(tree);
    }

    // Dynamically generate one 3D Illuminated Exhibition Kiosk per GitHub repository!
    const total = this.projects.length;
    this.projects.forEach((proj, idx) => {
      const kz = this.galleryStartZ - idx * this.kioskSpacing;
      const kx = 24.8;
      const kiosk = new THREE.Group();
      kiosk.position.set(kx, 2.5, kz);
      // Angled warmly toward oncoming travelers gliding down the East Promenade
      kiosk.rotation.y = -0.58;

      const pedestalH = proj.featured ? 1.25 : 0.92;
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(5.0, pedestalH, 1.15),
        proj.featured ? this.mats.brass : this.mats.stoneWarm
      );
      pedestal.position.y = pedestalH / 2;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      kiosk.add(pedestal);

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 3.55, 0.28),
        proj.featured ? this.mats.brass : this.mats.darkIron
      );
      frame.position.y = pedestalH + 1.88;
      frame.castShadow = true;
      kiosk.add(frame);

      const tex = createProjectPosterTexture(proj, idx);
      const poster = new THREE.Mesh(
        new THREE.PlaneGeometry(4.94, 3.28),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      poster.position.set(0, pedestalH + 1.88, 0.16);
      kiosk.add(poster);

      // Subtle warm gallery light hood above poster
      const hood = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.55), this.mats.darkIron);
      hood.position.set(0, pedestalH + 3.74, 0.25);
      kiosk.add(hood);

      const hoodGlow = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.16), this.mats.lampGlow);
      hoodGlow.position.set(0, pedestalH + 3.66, 0.36);
      kiosk.add(hoodGlow);

      // Floating glowing beacon gem above live or featured projects
      if (proj.live || proj.featured) {
        const gemMat = new THREE.MeshStandardMaterial({
          color: proj.live ? 0x6ee7b7 : 0xfbbf24,
          emissive: proj.live ? 0x34d399 : 0xf59e0b,
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.3,
        });
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), gemMat);
        gem.position.set(0, pedestalH + 4.45, 0.1);
        kiosk.add(gem);
        this.animated.kioskGems.push({ mesh: gem, baseY: pedestalH + 4.45, phase: idx * 0.9 });
      }

      // Compute approximate spline progress for jumping directly to this kiosk
      const tKiosk = lerp(0.66, 0.89, total > 1 ? idx / (total - 1) : 0.5);

      this._registerClickable(poster, {
        kind: "project",
        data: proj,
        focusProgress: tKiosk,
        highlightMesh: frame,
      });
      this._registerClickable(frame, {
        kind: "project",
        data: proj,
        focusProgress: tKiosk,
        highlightMesh: frame,
      });

      this.projectKiosks.push({ project: proj, group: kiosk, progress: tKiosk });
      this.scene.add(kiosk);
    });
  }

  _buildSunsetLighthousePier(rand) {
    const startZ = this.pierStartZ;
    const endZ = this.lighthouseZ + 6;
    const pierLen = Math.abs(endZ - startZ);
    const midZ = (startZ + endZ) / 2;

    // Warm timber pier stretching diagonally out over the glowing sunset river
    const pierGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, pierLen + 4), this.mats.pierWood);
    deck.position.set(0, 2.35, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pierGroup.add(deck);

    // Timber pilings going down into the water & glowing pier lantern posts
    for (let z = -pierLen / 2; z <= pierLen / 2; z += 5.5) {
      for (const sx of [-2.4, 2.4]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.2, 8), this.mats.wood);
        piling.position.set(sx, 0.8, z);
        pierGroup.add(piling);

        if (Math.abs(z) % 11 < 6) {
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), this.mats.lampGlow);
          lantern.position.set(sx, 3.05, z);
          pierGroup.add(lantern);
        }
      }
    }

    pierGroup.position.set(8.5, 0, midZ);
    pierGroup.rotation.y = 0.28;
    this.scene.add(pierGroup);

    // Rocky sunset islet & Iconic Striped Lighthouse at the tip of the pier
    const lhX = 0.5;
    const lhZ = this.lighthouseZ;
    const lh = new THREE.Group();
    lh.position.set(lhX, 0, lhZ);

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 1), this.mats.stoneWarm);
    rock.scale.set(1.3, 0.45, 1.3);
    rock.position.y = 0.9;
    rock.receiveShadow = true;
    lh.add(rock);

    // Tapered lighthouse bands (warm cream & sunset terracotta)
    const bands = [
      { y: 3.4,  r0: 2.8, r1: 2.45, h: 3.6, mat: this.mats.creamWall },
      { y: 7.0,  r0: 2.45, r1: 2.15, h: 3.6, mat: this.mats.terracotta },
      { y: 10.6, r0: 2.15, r1: 1.85, h: 3.6, mat: this.mats.creamWall },
      { y: 14.2, r0: 1.85, r1: 1.55, h: 3.6, mat: this.mats.terracotta },
    ];
    bands.forEach((b) => {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(b.r1, b.r0, b.h, 16), b.mat);
      seg.position.y = b.y;
      seg.castShadow = true;
      seg.receiveShadow = true;
      lh.add(seg);
    });

    // Gallery deck + glowing glass lantern room + cupola cap
    const deckRing = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.0, 0.5, 16), this.mats.darkIron);
    deckRing.position.y = 16.2;
    lh.add(deckRing);

    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 2.3, 14), this.mats.lampGlow);
    lanternGlass.position.y = 17.6;
    lh.add(lanternGlass);

    const cupola = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.2, 14), this.mats.plumRoof);
    cupola.position.y = 19.8;
    lh.add(cupola);

    // Smooth feathered volumetric golden light beam (no hard cone edge!)
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 17.6;
    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          // Cone uv.y runs 1.0 at lantern tip down to 0.0 at open wide end
          float along = smoothstep(0.0, 0.85, vUv.y);
          float alpha = along * along * 0.28;
          vec3 col = mix(vec3(1.0, 0.84, 0.56), vec3(1.0, 0.96, 0.82), along);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    for (const dir of [-1, 1]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(5.6, 38, 22, 1, true), beamMat);
      cone.rotation.z = dir * (Math.PI / 2);
      cone.position.x = dir * 19.2;
      beamPivot.add(cone);
    }
    lh.add(beamPivot);
    this.animated.lighthouseBeam = beamPivot;

    const lhLight = new THREE.PointLight(0xffd28a, 3.2, 42, 1.3);
    lhLight.position.set(0, 17.6, 0);
    lh.add(lhLight);

    // Clickable lighthouse opens Contact sheet
    this._registerClickable(lanternGlass, {
      kind: "contact",
      data: { title: "Let's Connect" },
      focusProgress: 1.0,
      highlightMesh: deckRing,
    });
    this._registerClickable(rock, {
      kind: "contact",
      data: { title: "Let's Connect" },
      focusProgress: 1.0,
      highlightMesh: deckRing,
    });

    // A couple cozy trees on the islet edge
    const t = buildStylizedTree(this.mats.trunk, this.mats.foliage, 0.78, rand);
    t.position.set(-4.2, 2.1, 2.2);
    lh.add(t);
    this.animated.trees.push(t);

    this.scene.add(lh);
  }

  _buildLivingDetails(rand) {
    // 1. Peaceful wooden riverboats gliding down the river channel
    const boatConfigs = [
      { x: 3.5, zMin: -75, zMax: 24, speed: 1.6, dir: -1, z: 4 },
      { x: -1.8, zMin: this.pierStartZ, zMax: -108, speed: 1.4, dir: 1, z: -155 },
      { x: 5.5, zMin: this.pierStartZ - 10, zMax: -112, speed: 1.2, dir: -1, z: -190 },
    ];
    boatConfigs.forEach((cfg) => {
      const boat = buildRiverBoat(this.mats.wood, this.mats.sail, this.mats.lampGlow);
      boat.position.set(cfg.x, 0.05, cfg.z);
      boat.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
      this.scene.add(boat);
      this.animated.boats.push({ mesh: boat, ...cfg, phase: rand() * 6 });
    });

    // 2. Soaring stylized origami sunset birds
    for (let i = 0; i < 12; i++) {
      const bird = buildOrigamiBird(this.mats.bird);
      const radius = 18 + rand() * 34;
      const cx = (rand() - 0.5) * 35;
      const cy = 14 + rand() * 14;
      const cz = -20 - rand() * (Math.abs(this.lighthouseZ) - 20);
      bird.scale.setScalar(0.65 + rand() * 0.45);
      this.scene.add(bird);
      this.animated.birds.push({
        mesh: bird,
        cx, cy, cz, radius,
        angle: rand() * Math.PI * 2,
        speed: 0.22 + rand() * 0.22,
        flapSpeed: 5.2 + rand() * 2.5,
      });
    }

    // 3. Warm golden sunset dust / fireflies shimmering gently over water & promenades
    const moteCount = 320;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (rand() - 0.5) * 90;
      positions[i * 3 + 1] = 1.2 + rand() * 16;
      positions[i * 3 + 2] = 28 - rand() * (Math.abs(this.lighthouseZ) + 60);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffe5b0,
      size: 0.22,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    this.scene.add(dust);
    this.animated.dust = dust;
  }

  _registerClickable(mesh, meta) {
    mesh.userData.interactive = meta;
    this.clickables.push(mesh);
  }

  /* ----------------------------------------------------------- camera path */

  _buildCameraSpline() {
    const gStart = this.galleryStartZ;
    const gMid = (this.galleryStartZ + this.galleryEndZ) / 2;
    const gEnd = this.galleryEndZ;
    const pStart = this.pierStartZ;
    const lhZ = this.lighthouseZ;

    // Carefully choreographed scenic path with clean lens clearances:
    // Arrival Overlook → Under Arch onto West Promenade → About Story Pavilion →
    // Across Grand Skill Bridge → Monsoon Observatory → Waterfront Project Gallery → Sunset Pier
    const camPts = [
      new THREE.Vector3(10.5,  6.4,  20),          // 0: Welcome (Arrival Overlook)
      new THREE.Vector3(2.8,   4.8,  -4),          // 1: gliding across river toward arch
      new THREE.Vector3(-1.5,  4.4, -22),          // 2: passing beneath wide stone arch
      new THREE.Vector3(-10.2, 5.1, -40),          // 3: arriving onto West Promenade
      new THREE.Vector3(-9.6,  5.2, -55),          // 4: About Me (Story Pavilion framed cleanly)
      new THREE.Vector3(-10.2, 5.2, -76),          // 5: strolling toward Grand Bridge
      new THREE.Vector3(-6.2,  5.8, -92),          // 6: Skills (Grand Arch Bridge & 4 Skill Totems)
      new THREE.Vector3(5.5,   5.8, -92),          // 7: crossing bridge center
      new THREE.Vector3(16.8,  5.8, -98),          // 8: arriving on East Bank Plaza
      new THREE.Vector3(15.2,  6.4, -112),         // 9: Flagship (full view of Monsoon Observatory!)
      new THREE.Vector3(17.6,  5.5, -134),         // 10: entering Waterfront Project Gallery
      new THREE.Vector3(17.8,  5.1, gStart + 12),  // 11: Projects (start of sunlit Project Boulevard!)
      new THREE.Vector3(17.8,  5.0, gMid),         // 12: mid Project Gallery
      new THREE.Vector3(17.6,  5.0, gEnd + 2),     // 13: end of Project Gallery
      new THREE.Vector3(10.8,  5.0, pStart - 6),   // 14: stepping onto wooden Sunset Pier
      new THREE.Vector3(6.8,   5.3, pStart - 16),  // 15: Connect (Sunset Lighthouse Pier vista!)
    ];

    const lookPts = [
      new THREE.Vector3(-1.5,  6.4, -28),          // 0: bridge, promenade, sky title & lattice tower
      new THREE.Vector3(-4.5,  5.2, -32),          // 1
      new THREE.Vector3(-12.0, 4.6, -46),          // 2
      new THREE.Vector3(-21.0, 4.7, -56),          // 3
      new THREE.Vector3(-23.0, 4.9, -56),          // 4: centered cleanly on Story Pavilion & plaques
      new THREE.Vector3(-3.0,  5.0, -92),          // 5
      new THREE.Vector3(9.0,   5.2, -92),          // 6: gazing straight across bridge & Skill Totems
      new THREE.Vector3(19.0,  5.3, -98),          // 7
      new THREE.Vector3(27.0,  5.5, -118),         // 8
      new THREE.Vector3(31.2,  5.4, -124),         // 9: centered squarely on Monsoon Observatory!
      new THREE.Vector3(25.2,  4.8, gStart - 4),   // 10
      new THREE.Vector3(25.0,  4.7, gStart - 10),  // 11: sweeping down the 3D GitHub Project Boulevard
      new THREE.Vector3(25.0,  4.6, gMid - 10),    // 12
      new THREE.Vector3(24.2,  4.6, gEnd - 9),     // 13
      new THREE.Vector3(1.5,   7.4, lhZ),          // 14
      new THREE.Vector3(0.5,   8.8, lhZ),          // 15: pier lanterns leading straight to Lighthouse!
    ];

    this.camCurve = new THREE.CatmullRomCurve3(camPts, false, "catmullrom", 0.45);
    this.lookCurve = new THREE.CatmullRomCurve3(lookPts, false, "catmullrom", 0.45);

    // Find the exact arc-length parameter t on camCurve closest to any waypoint
    const findT = (targetPt, lo = 0, hi = 1) => {
      let bestT = lo;
      let bestD = Infinity;
      const steps = 320;
      for (let i = 0; i <= steps; i++) {
        const t = lo + ((hi - lo) * i) / steps;
        const d = this.camCurve.getPointAt(t).distanceToSquared(targetPt);
        if (d < bestD) {
          bestD = d;
          bestT = t;
        }
      }
      return bestT;
    };

    const tWelcome  = 0.0;
    const tAbout    = findT(camPts[4], 0.10, 0.40);
    const tSkills   = findT(camPts[6], 0.25, 0.55);
    const tFlagship = findT(camPts[9], 0.38, 0.70);
    const tProjects = findT(camPts[11], 0.50, 0.85);
    const tContact  = 1.0;

    // Named zone stops with exact arc-length midpoints so HUD switches smoothly at each landmark
    this.zones = [
      { id: "welcome",  label: "Welcome",   t: tWelcome,  range: [0.00, (tWelcome + tAbout) * 0.5] },
      { id: "about",    label: "About Me",  t: tAbout,    range: [(tWelcome + tAbout) * 0.5, (tAbout + tSkills) * 0.5] },
      { id: "skills",   label: "Skills",    t: tSkills,   range: [(tAbout + tSkills) * 0.5, (tSkills + tFlagship) * 0.5] },
      { id: "flagship", label: "Flagship",  t: tFlagship, range: [(tSkills + tFlagship) * 0.5, (tFlagship + tProjects) * 0.5] },
      { id: "projects", label: "Projects",  t: tProjects, range: [(tFlagship + tProjects) * 0.5, (tProjects + tContact) * 0.5 + 0.08] },
      { id: "contact",  label: "Connect",   t: tContact,  range: [(tProjects + tContact) * 0.5 + 0.08, 1.01] },
    ];

    // Refine exact project kiosk focusProgress values based on closest spline points
    this.projectKiosks.forEach((entry) => {
      const targetZ = entry.group.position.z + 9.2;
      let bestT = tProjects;
      let bestDist = Infinity;
      for (let s = Math.floor(tProjects * 200); s <= 194; s++) {
        const t = s / 200;
        const p = this.camCurve.getPointAt(t);
        const d = Math.abs(p.z - targetZ);
        if (d < bestDist) {
          bestDist = d;
          bestT = t;
        }
      }
      entry.progress = bestT;
      entry.group.traverse((child) => {
        if (child.userData.interactive) child.userData.interactive.focusProgress = bestT;
      });
    });

    // Update About & Skills & Flagship clickable focusProgress values too
    this.clickables.forEach((mesh) => {
      const m = mesh.userData.interactive;
      if (!m) return;
      if (m.kind === "about" || m.kind === "milestone") m.focusProgress = tAbout;
      else if (m.kind === "skill") m.focusProgress = tSkills;
      else if (m.kind === "contact") m.focusProgress = tContact;
    });

    // Snap initial camera cleanly to Zone 0
    this._applySplineCamera(0, true);
  }

  /* ----------------------------------------------------------- controls */

  _bindEvents() {
    window.addEventListener("resize", () => this._resize());

    // Wheel scroll moves smoothly forward/back along the 3D world
    window.addEventListener("wheel", (e) => {
      if (this._isOverlayOpen() || this.freeMode) return;
      this.autoTour = false;
      this.cb.onAutoTourChange?.(false);
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      this.targetProgress = clamp(this.targetProgress + delta * 0.00022, 0, 1);
    }, { passive: true });

    // Pointer move: parallax + 3D hover raycasting + drag travel / free look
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
          const dragDelta = (-dx * 0.00055) + (-dy * 0.00045);
          this.targetProgress = clamp(this.targetProgress + dragDelta, 0, 1);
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
      if (wasClick && !this._isOverlayOpen()) {
        this._handleClick(e);
      }
    });

    // Keyboard navigation (arrows/WASD + 1-6 zone shortcuts)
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

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
  }

  _isOverlayOpen() {
    return document.body.classList.contains("modal-open") || !document.body.classList.contains("entered");
  }

  _checkHover() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    const hit = hits.length && hits[0].distance < 70 ? hits[0].object : null;
    if (hit !== this.hoveredHit) {
      this.hoveredHit = hit;
      this.canvas.style.cursor = hit ? "pointer" : (this.freeMode ? "grab" : "grab");
    }
  }

  _handleClick(e) {
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    if (hits.length && hits[0].distance < 78) {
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
    if (this.autoTour && this.targetProgress >= 0.98) {
      this.targetProgress = 0;
    }
    this.cb.onAutoTourChange?.(this.autoTour);
    return this.autoTour;
  }

  setFreeMode(enabled) {
    this.freeMode = enabled;
    if (enabled) {
      this.autoTour = false;
      this.cb.onAutoTourChange?.(false);
      // Initialize yaw/pitch from current camera facing so transition is seamless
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

    if (snap) {
      this.camera.position.copy(pos);
    } else {
      this.camera.position.lerp(pos, 0.14);
    }

    // Subtle responsive pointer parallax so depth immediately pops
    const parallaxLook = look.clone();
    parallaxLook.x += this.smoothPointer.x * 1.45;
    parallaxLook.y += this.smoothPointer.y * 0.85;
    this.camera.lookAt(parallaxLook);
  }

  _notifyZone(force = false) {
    const z = this.zones.find((item) => this.progress >= item.range[0] && this.progress < item.range[1])
      || this.zones[this.zones.length - 1];
    if (force || z.id !== this.activeZoneId) {
      this.activeZoneId = z.id;
      this.cb.onZoneChange?.(z);
    }
  }

  /* ----------------------------------------------------------- main loop */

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
    // 1. Shader uniforms
    this.sky.material.uniforms.uTime.value = t;
    this.water.material.uniforms.uTime.value = t;

    // 2. Smooth pointer parallax
    this.smoothPointer.x = lerp(this.smoothPointer.x, this.pointer.x, 1 - Math.exp(-dt * 4));
    this.smoothPointer.y = lerp(this.smoothPointer.y, this.pointer.y, 1 - Math.exp(-dt * 4));

    // 3. Camera movement (Guided Spline OR Free Explore WASD)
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

      // Gentle scenic world bounds so explorer stays in the city
      this.camera.position.x = clamp(this.camera.position.x, -36, 46);
      this.camera.position.y = clamp(this.camera.position.y, 3.8, 28);
      this.camera.position.z = clamp(this.camera.position.z, this.lighthouseZ - 12, 30);

      const euler = new THREE.Euler(this.freePitch, this.freeYaw, 0, "YXZ");
      this.camera.quaternion.setFromEuler(euler);
    } else {
      if (this.autoTour && !this._isOverlayOpen()) {
        this.targetProgress = clamp(this.targetProgress + dt * 0.022, 0, 1);
        if (this.targetProgress >= 0.999) {
          this.autoTour = false;
          this.cb.onAutoTourChange?.(false);
        }
      }
      const prev = this.progress;
      this.progress = lerp(this.progress, this.targetProgress, 1 - Math.exp(-dt * 5.2));
      this._applySplineCamera(this.progress, false);

      if (Math.abs(this.progress - prev) > 0.00005) {
        this.cb.onProgress?.(this.progress);
        this._notifyZone(false);
      }
    }

    // Keep sky dome centered on camera so horizon is infinite
    this.sky.mesh.position.copy(this.camera.position);

    // 4. Animate living world elements
    // Gentle breeze swaying tree crowns
    for (const tree of this.animated.trees) {
      const c = tree.userData.crown;
      const p = tree.userData.phase;
      c.rotation.z = Math.sin(t * 1.1 + p) * 0.04;
      c.rotation.x = Math.cos(t * 0.85 + p) * 0.03;
    }

    // Floating Arrival Sky Title gentle hover + poetic fade as you travel past Zone 0
    if (this.animated.skySign) {
      this.animated.skySign.position.y = 12.2 + Math.sin(t * 0.9) * 0.25;
      const fade = this.freeMode ? 1 : clamp(1 - (this.progress - 0.035) / 0.06, 0, 1);
      this.animated.skySign.material.opacity = fade;
      this.animated.skySign.visible = fade > 0.01;
    }

    // Riverboats gliding peacefully along the river
    for (const b of this.animated.boats) {
      b.mesh.position.z += b.dir * b.speed * dt;
      b.mesh.position.y = 0.06 + Math.sin(t * 2.1 + b.phase) * 0.07;
      b.mesh.rotation.z = Math.sin(t * 1.5 + b.phase) * 0.04;
      if (b.dir < 0 && b.mesh.position.z < b.zMin) b.mesh.position.z = b.zMax;
      if (b.dir > 0 && b.mesh.position.z > b.zMax) b.mesh.position.z = b.zMin;
    }

    // Origami sunset birds circling gracefully
    for (const bird of this.animated.birds) {
      bird.angle += bird.speed * dt;
      const nx = bird.cx + Math.cos(bird.angle) * bird.radius;
      const nz = bird.cz + Math.sin(bird.angle) * bird.radius;
      const ny = bird.cy + Math.sin(t * 1.1 + bird.angle) * 1.2;
      bird.mesh.position.set(nx, ny, nz);
      bird.mesh.rotation.y = -bird.angle;
      const flap = Math.sin(t * bird.flapSpeed + bird.angle) * 0.45;
      bird.mesh.userData.leftWing.rotation.z = flap;
      bird.mesh.userData.rightWing.rotation.z = -flap;
    }

    // Rotating Skill Totems & Story Orb
    for (const item of this.animated.totems) {
      item.mesh.rotation.y = t * item.speed + item.phase;
      item.mesh.rotation.x = Math.sin(t * 0.7 + item.phase) * 0.25;
      item.mesh.position.y = item.baseY + Math.sin(t * 1.8 + item.phase) * 0.14;
      if (item.halo) {
        item.halo.rotation.z = -t * 0.8 + item.phase;
      }
    }

    // Live Monsoon Observatory animation: bobbing cloud, falling rain, wave-like onion price bars!
    if (this.animated.cloudGroup) {
      this.animated.cloudGroup.rotation.y = t * 0.22;
      this.animated.cloudGroup.position.y = 5.85 + Math.sin(t * 1.2) * 0.18;
    }
    if (this.animated.rainDrops) {
      const pos = this.animated.rainDrops.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 3.8;
        if (y < 1.45) y = 5.5;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
    for (const b of this.animated.onionBars) {
      const h = 0.75 + (Math.sin(t * 1.7 + b.phase) * 0.5 + 0.5) * 1.85;
      b.mesh.scale.y = h;
      b.mesh.position.y = 1.42 + h / 2;
    }

    // Spinning beacon gems above live/featured Project Kiosks
    for (const g of this.animated.kioskGems) {
      g.mesh.rotation.y = t * 1.8 + g.phase;
      g.mesh.position.y = g.baseY + Math.sin(t * 2.2 + g.phase) * 0.16;
    }

    // Sweeping Sunset Lighthouse volumetric light beam
    if (this.animated.lighthouseBeam) {
      this.animated.lighthouseBeam.rotation.y = t * 0.42;
    }

    // Gently drifting sunset golden dust motes
    if (this.animated.dust) {
      this.animated.dust.position.y = Math.sin(t * 0.4) * 0.35;
    }
  }
}
