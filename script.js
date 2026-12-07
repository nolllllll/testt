
const canvas = document.getElementById("bouquet");
const ctx = canvas.getContext("2d");

// Original settings
const FPS = 24;
const SPIN_SPEED = 0.6;
const TILT = 0.30;
const CAM_DIST = 4.0;
const MESSAGE = "tua bau jarang mandi";
const NUM_HEARTS = 12;
const PIVOT_Y = 0.2;

const WHITE = [255, 254, 253, 231];
const BABY_BLUE = [110, 111, 117, 153, 159, 189];
const PINK = [125, 162, 168, 205, 211, 218, 225];
const RED = [52, 88, 124, 160, 196, 203];
const PURPLE = [54, 91, 97, 134, 140, 183];
const YELLOW = [136, 178, 214, 220, 226, 229];
const ORANGE = [130, 166, 202, 208, 214, 216];
const GOLD_CENTER = [94, 136, 178, 214, 220];
const DARK_CENTER = [52, 58, 94, 130, 136];
const GREENS = [22, 28, 28, 34, 35, 71, 77, 114];
const PAPER = [101, 144, 187, 223, 230, 231];
const RIBBON = [88, 125, 161, 197, 204, 211];
const HEART_COLORS = [161, 197, 204, 205, 211, 218];
const MSG_COLORS = [161, 168, 205, 211, 218, 225, 218, 211, 205, 168];
const SHADE = ".:-=+*@";
const PETAL_SHADE = "+*#%";


const L = [-0.45, 0.6, 0.66];
const L_MAG = Math.hypot(...L);
const [LX, LY, LZ] = L.map(v => v / L_MAG);

const DISC_TYPES = [
  [BABY_BLUE, GOLD_CENTER, 13],
  [PINK, GOLD_CENTER, 8],
  [RED, DARK_CENTER, 6],
  [PURPLE, GOLD_CENTER, 7],
  [YELLOW, DARK_CENTER, 12],
  [ORANGE, DARK_CENTER, 9]
];

const TULIP_COLORS = [RED, PINK, YELLOW];

let width = 0;
let height = 0;
let cols = 0;
let rows = 0;
let cellW = 9;
let cellH = 16;
let angle = 0;
let scene;
let hearts = [];
let startTime = performance.now();
let lastFrame = 0;

// Deterministic random generator, like Python's Random(21)
function makeRandom(seed) {
  let state = seed >>> 0;

  return function() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const rnd = makeRandom(21);

function random(min, max) {
  return min + Math.random() * (max - min);
}

function norm(v) {
  const m = Math.hypot(...v) || 1;
  return v.map(x => x / m);
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

function add(p, d, k) {
  return [
    p[0] + d[0] * k,
    p[1] + d[1] * k,
    p[2] + d[2] * k
  ];
}

function buildScene() {
  const pts = [];
  const neck = [0, -0.12, 0];
  const C = [0, 0.12, 0];
  const D = 0.64;
  const N = 10;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const heads = [];

  for (let i = 0; i < N; i++) {
    const el = (88 - 60 * Math.sqrt(i / (N - 1))) * Math.PI / 180;
    const az = i * golden;

    const d = [
      Math.cos(el) * Math.cos(az),
      Math.sin(el),
      Math.cos(el) * Math.sin(az)
    ];

    const pos = add(C, d, D * (0.92 + rnd() * 0.13));
    heads.push([pos, norm(d)]);
  }

  const tulipSlots = new Set([3, 8]);
  const flowers = [];
  let discI = 0;

  heads.forEach(([pos, axis], idx) => {
    const base = add(pos, axis, -0.03);

    for (let j = 0; j < 70; j++) {
      const t = j / 69;
      const p = [
        base[0] + (neck[0] - base[0]) * t,
        base[1] + (neck[1] - base[1]) * t,
        base[2] + (neck[2] - base[2]) * t
      ];

      pts.push([
        ...p, axis[0], 0, axis[2], GREENS,
        -0.15, true, null
      ]);
    }

    if (tulipSlots.has(idx)) {
      const nT = [...tulipSlots].filter(k => k < idx).length;

      flowers.push([
        pos, "tulip",
        TULIP_COLORS[nT % TULIP_COLORS.length],
        null, 0, 0.11, rnd() * 6.28
      ]);
    } else {
      const [petals, center, nPet] =
        DISC_TYPES[discI++ % DISC_TYPES.length];

      flowers.push([
        pos, "disc", petals, center,
        nPet, 0.12 + rnd() * 0.02, rnd() * 6.28
      ]);
    }
  });

  // Leaves
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.4) / 8 * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const base = [0.26 * c, 0.30, 0.26 * s];
    const d = norm([c, 0.15, s]);
    const side = [-s, 0, c];
    const n = norm(cross(side, d));
    const L = 0.30;
    const W = 0.07;

    for (let ti = 0; ti < 32; ti++) {
      const t = ti / 31;

      for (let wi = -5; wi <= 5; wi++) {
        const w = wi / 5;
        const curl = 0.025 * w * w;

        const p = [
          base[0] + d[0] * L * t +
            side[0] * W * Math.sin(Math.PI * t) * w + n[0] * curl,
          base[1] + d[1] * L * t - 0.10 * t * t + n[1] * curl,
          base[2] + d[2] * L * t +
            side[2] * W * Math.sin(Math.PI * t) * w + n[2] * curl
        ];

        const rib = wi === 0 ? -0.25 : 0;

        pts.push([
          ...p, ...n, GREENS, rib, true, null
        ]);
      }
    }
  }

  // Wrapping paper
  const y0 = -0.20;
  const y1 = 0.30;
  const r0 = 0.06;
  const r1 = 0.36;
  const k = (r1 - r0) / (y1 - y0);

  for (let i = 0; i < 50; i++) {
    const t = i / 49;
    const r = r0 + (r1 - r0) * t;
    const count = Math.max(8, Math.floor(170 * r));

    for (let j = 0; j < count; j++) {
      const ph = (j + rnd()) / count * Math.PI * 2;
      const c = Math.cos(ph);
      const s = Math.sin(ph);
      let y = y0 + (y1 - y0) * t;

      if (t > 0.9) y += 0.03 * Math.sin(9 * ph);

      const fold = 0.3 * (Math.abs(Math.sin(5 * ph)) - 0.6);
      const nn = norm([c, -k, s]);

      pts.push([
        r * c, y, r * s,
        ...nn, PAPER, fold, false, null
      ]);
    }
  }

  // Bottom stems
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const sx = 0.025 * Math.cos(a);
    const sz = 0.025 * Math.sin(a);

    for (let j = 0; j < 40; j++) {
      const t = j / 39;

      pts.push([
        sx * (1 + 1.2 * t),
        -0.20 - 0.30 * t,
        sz * (1 + 1.2 * t),
        Math.cos(a), 0, Math.sin(a),
        GREENS, -0.1, true, null
      ]);
    }
  }

  // Ribbon around the bouquet
  const by = -0.12;
  const br = r0 + k * (by - y0) + 0.01;

  for (let j = 0; j < 90; j++) {
    const ph = j / 90 * Math.PI * 2;

    for (const dy of [-0.012, 0, 0.012]) {
      pts.push([
        br * Math.cos(ph), by + dy, br * Math.sin(ph),
        Math.cos(ph), 0, Math.sin(ph),
        RIBBON, 0, false, null
      ]);
    }
  }

  const knot = [0, by, br + 0.01];

  for (const side of [-1, 1]) {
    for (let j = 0; j < 70; j++) {
      const a = j / 70 * Math.PI * 2;
      const lx = side * (0.07 + 0.07 * Math.cos(a));
      const ly = 0.04 * Math.sin(a) +
        0.02 * (0.07 + 0.07 * Math.cos(a)) / 0.14;

      for (const fill of [1, 0.7]) {
        pts.push([
          knot[0] + lx * fill,
          knot[1] + ly * fill,
          knot[2] + 0.01,
          side * 0.3, 0.2, 0.93,
          RIBBON, 0.1, true, null
        ]);
      }
    }

    for (let j = 0; j < 30; j++) {
      const t = j / 29;

      pts.push([
        knot[0] + side * 0.06 * t,
        knot[1] - 0.15 * t,
        knot[2] + 0.015,
        side * 0.2, 0, 0.98,
        RIBBON, -0.05 + 0.05 * Math.sin(t * 9),
        true, null
      ]);
    }
  }

  for (const dx of [-0.01, 0, 0.01]) {
    pts.push([
      dx, by, knot[2] + 0.02,
      0, 0, 1, RIBBON, 0.2, true, "@"
    ]);
  }

  // Baby's breath
  const babies = [];

  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    const el = 0.3 + rnd() * 1.1;
    const rr = 0.40 + rnd() * 0.18;

    babies.push([
      rr * Math.cos(a) * Math.cos(el),
      C[1] + rr * Math.sin(el),
      rr * Math.sin(a) * Math.cos(el),
      rnd() * 6.28
    ]);
  }

  // Sparkles
  const sparkles = [];

  for (let i = 0; i < 50; i++) {
    const a = rnd() * Math.PI * 2;
    const rr = 0.75 + rnd() * 0.20;

    sparkles.push([
      rr * Math.cos(a),
      -0.3 + rnd() * 1.3,
      rr * Math.sin(a),
      rnd() * 6.28,
      1.5 + rnd() * 2.5
    ]);
  }

  return { pts, flowers, babies, sparkles };
}

// Convert the original terminal 256-colour palette to RGB
function ansiColor(n) {
  const basic = [
    [0,0,0],[128,0,0],[0,128,0],[128,128,0],
    [0,0,128],[128,0,128],[0,128,128],[192,192,192],
    [128,128,128],[255,0,0],[0,255,0],[255,255,0],
    [0,0,255],[255,0,255],[0,255,255],[255,255,255]
  ];

  if (n < 16) return `rgb(${basic[n].join(",")})`;

  if (n >= 232) {
    const v = 8 + (n - 232) * 10;
    return `rgb(${v},${v},${v})`;
  }

  const v = n - 16;
  const levels = [0, 95, 135, 175, 215, 255];

  const r = levels[Math.floor(v / 36)];
  const g = levels[Math.floor((v % 36) / 6)];
  const b = levels[v % 6];

  return `rgb(${r},${g},${b})`;
}

function render(t) {
  const { pts, flowers, babies, sparkles } = scene;

  const chars = Array.from(
    { length: rows },
    () => Array(cols).fill(" ")
  );

  const colors = Array.from(
    { length: rows },
    () => Array(cols).fill(0)
  );

  const zbuf = Array.from(
    { length: rows },
    () => Array(cols).fill(-1e9)
  );

  const viewRows = rows - 2;
  const scale = Math.max(
    1,
    Math.min((viewRows - 2) / 1.45, (cols - 2) / 2.7)
  );

  const sxScale = scale * 2;
  const cx = cols / 2;
  const cy = 1 + 0.78 * scale;

  const ang = t * SPIN_SPEED;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const ct = Math.cos(TILT);
  const st = Math.sin(TILT);

  function project(x, y, z) {
    const xr = x * ca - z * sa;
    const zr = x * sa + z * ca;
    const yp = y - PIVOT_Y;
    const yt = yp * ct - zr * st;
    const zt = yp * st + zr * ct;
    const f = CAM_DIST / (CAM_DIST - zt);

    return [
      Math.floor(cx + xr * f * sxScale),
      Math.floor(cy - yt * f * scale),
      zt
    ];
  }

  function projectF(x, y, z) {
    const xr = x * ca - z * sa;
    const zr = x * sa + z * ca;
    const yp = y - PIVOT_Y;
    const yt = yp * ct - zr * st;
    const zt = yp * st + zr * ct;
    const f = CAM_DIST / (CAM_DIST - zt);

    return [cx + xr * f * sxScale, cy - yt * f * scale, zt, f];
  }

  function plot(col, row, z, ch, color) {
    if (
      row >= 0 && row < viewRows &&
      col >= 0 && col < cols &&
      z > zbuf[row][col]
    ) {
      zbuf[row][col] = z;
      chars[row][col] = ch;
      colors[row][col] = color;
    }
  }

  // Hearts
  for (const h of hearts) {
  const x = h[0] + 0.025 * Math.sin(t * 0.8 + h[3]);
  const y = (h[1] - t * 0.035 + 1) % 1;

  const col = Math.floor(x * cols);
  const row = Math.floor(y * viewRows);

  plot(col, row, -50, "♥", h[4]);
}

  // Main 3D point cloud
  for (const p of pts) {
    const [x,y,z,nx,ny,nz,pal,tone,twoSided,override] = p;
    const [col,row,zt] = project(x,y,z);

    const nxr = nx * ca - nz * sa;
    const nzr = nx * sa + nz * ca;
    const nyt = ny * ct - nzr * st;
    const nzt = ny * st + nzr * ct;

    let dot = nxr * LX + nyt * LY + nzt * LZ;

    if (twoSided && dot < 0) dot = -dot * 0.55;

    let b = 0.25 + 0.75 * Math.max(0,dot) + tone;
    b = Math.min(0.999,Math.max(0,b));

    const ch = override === "P"
      ? PETAL_SHADE[Math.floor(b * PETAL_SHADE.length)]
      : override || SHADE[Math.floor(b * SHADE.length)];

    plot(col,row,zt,ch,pal[Math.floor(b * pal.length)]);
  }

  // Flower heads
  for (const flower of flowers) {
    const [pos,kind,pal,cpal,nPet,R,seed] = flower;
    const [fx,fy,zt,f] = projectF(...pos);

    const rx = R * f * sxScale;
    const ry = R * f * scale;

    const dim = -0.4 * (
      1 - Math.min(1,Math.max(0,(zt + 0.6) / 1.2))
    );

    const rot = seed + ang * 0.7;

    for (
      let row = Math.floor(fy - ry) - 1;
      row < Math.floor(fy + ry) + 2;
      row++
    ) {
      const dy = (row + 0.5 - fy) / ry;

      for (
        let col = Math.floor(fx - rx) - 1;
        col < Math.floor(fx + rx) + 2;
        col++
      ) {
        const dx = (col + 0.5 - fx) / rx;

        if (kind === "disc") {
          const s = Math.sqrt(dx*dx + dy*dy);
          if (s > 1) continue;

          if (s < 0.3) {
            let b = 0.55 - 0.35*dx - 0.35*dy + dim;
            b = Math.min(0.999,Math.max(0,b));

            plot(
              col,row,zt+0.06,
              s < 0.17 ? "@" : "o",
              cpal[Math.floor(b*cpal.length)]
            );
            continue;
          }

          const ph = Math.atan2(dy,dx);
          const reach = 0.32 + 0.68 *
            Math.abs(Math.cos(nPet*(ph+rot)/2))**0.7;

          if (s > reach) continue;

          const edge = s > reach - 0.14 ? -0.22 : 0;
          let b = 0.62 - 0.22*dx - 0.28*dy +
            0.12*s + edge + dim;

          b = Math.min(0.999,Math.max(0,b));

          plot(
            col,row,zt+0.04*(1-s),
            PETAL_SHADE[Math.floor(b*PETAL_SHADE.length)],
            pal[Math.floor(b*pal.length)]
          );
        } else {
          const v = (1-dy)/2;
          if (v < 0 || v > 1) continue;

          const hw = 0.62 * Math.sin(
            Math.PI*0.5*Math.min(1,v*1.5+0.05)
          );

          if (hw <= 0 || Math.abs(dx) > hw) continue;

          const xn = dx/hw;

          if (v > 0.72 + 0.28*Math.cos(1.5*Math.PI*xn)**2)
            continue;

          const seam =
            Math.abs(Math.abs(xn)-0.33)<0.12 && v>0.3
              ? -0.25 : 0;

          let b = 0.55 - 0.3*xn + 0.1*v + seam + dim;
          b = Math.min(0.999,Math.max(0,b));

          plot(
            col,row,zt+0.03,
            PETAL_SHADE[Math.floor(b*PETAL_SHADE.length)],
            pal[Math.floor(b*pal.length)]
          );
        }
      }
    }
  }

  // Baby's breath
  for (const [x,y,z,phase] of babies) {
    const [col,row,zt] = project(x,y,z);
    const star = Math.sin(t*2+phase)>0.6;

    plot(col,row,zt+0.02,star?"*":"·",star?231:255);
  }

  // Twinkling sparkles
  for (const [x,y,z,phase,speed] of sparkles) {
    const [col,row,zt] = project(x,y,z);
    const tw = Math.sin(t*speed+phase);

    if (tw > 0.85) plot(col,row,zt,"*",231);
    else if (tw > 0.4) plot(col,row,zt,"+",225);
    else if (tw > 0) plot(col,row,zt,"·",218);
  }

  // Message
  const mrow = rows-2;
  const start = Math.max(0,Math.floor((cols-MESSAGE.length)/2));
  const shift = Math.floor(t*6);

  for (let i=0;i<MESSAGE.length;i++) {
    if (start+i<cols) {
      chars[mrow][start+i] = MESSAGE[i];
      colors[mrow][start+i] =
        MSG_COLORS[(i+shift)%MSG_COLORS.length];
    }
  }

  // Draw the character grid
  ctx.clearRect(0,0,width,height);
  ctx.font = `${cellH*0.82}px monospace`;
  ctx.textBaseline = "top";

  for (let r=0;r<rows;r++) {
    let lastColor = -1;

    for (let c=0;c<cols;c++) {
      const ch = chars[r][c];
      const color = colors[r][c];

      if (ch === " ") continue;

      if (color !== lastColor) {
        ctx.fillStyle = ansiColor(color);
        lastColor = color;
      }

      ctx.fillText(ch,c*cellW,r*cellH);
    }
  }
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  width = rect.width;
  height = rect.height;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Responsive character sizing
  cellW = width < 500 ? 6 : 9;
  cellH = width < 500 ? 11 : 16;

  cols = Math.max(20, Math.floor(width / cellW));
  rows = Math.max(12, Math.floor(height / cellH));
}

function animate(now) {
  if (now-lastFrame >= 1000/FPS) {
    lastFrame = now;
    render((now-startTime)/1000);
  }

  requestAnimationFrame(animate);
}

scene = buildScene();
hearts = Array.from({ length: NUM_HEARTS }, () => [
  Math.random(),
  Math.random(),
  0,
  Math.random() * Math.PI * 2,
  HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)]
]);
resize();

window.addEventListener("resize",resize);

requestAnimationFrame(animate);
