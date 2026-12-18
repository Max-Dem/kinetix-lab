#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUTPUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public/images');
const TAU = Math.PI * 2;
const EPSILON = 0.000025;
const MAIN_SIZE = [1400, 1050];
const DETAIL_SIZE = [1600, 1100];
const CAMERA_DISTANCE = 9;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const mix = (a, b, t) => a + (b - a) * t;
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (a, s) => a.map((x) => x * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a) => {
  const length = Math.hypot(...a);
  return length > 1e-12 ? mul(a, 1 / length) : [0, 1, 0];
};
const signedPower = (x, power) => Math.sign(x) * Math.abs(x) ** power;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const f = (x) => (Math.abs(x) < 0.0005 ? '0' : x.toFixed(2));
const rgb = (c) => `rgb(${c.map((x) => Math.round(clamp(x) * 255)).join(',')})`;
const hexColor = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const linear = (c) => c.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
const srgb = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const filmic = (x) => clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
const luma = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;

function rotate(p, angles) {
  const [cx, cy, cz] = angles.map(Math.cos);
  const [sx, sy, sz] = angles.map(Math.sin);
  const y = p[1] * cx - p[2] * sx;
  const z = p[1] * sx + p[2] * cx;
  const x = p[0] * cy + z * sy;
  const zz = -p[0] * sy + z * cy;
  return [x * cz - y * sz, x * sz + y * cz, zz];
}

function normalAt(evaluate, u, v, orientation = 1) {
  const du = sub(evaluate(u + EPSILON, v), evaluate(u - EPSILON, v));
  const dv = sub(evaluate(u, v + EPSILON), evaluate(u, v - EPSILON));
  return mul(normalize(cross(du, dv)), orientation);
}

/** A swept, optionally twisted superelliptic tube around a closed 3D curve. */
function sweptTube(path, width, depth = width, twist = () => 0, power = 1, reference = [0, 0, 1]) {
  return (u, v) => {
    const theta = TAU * v;
    const p = path(u);
    const tangent = normalize(sub(path(u + EPSILON), path(u - EPSILON)));
    const guide = Math.abs(dot(tangent, reference)) > 0.98 ? [1, 0, 0] : reference;
    const radial = normalize(cross(tangent, guide));
    const binormal = normalize(cross(radial, tangent));
    const angle = twist(u);
    const n = add(mul(radial, Math.cos(angle)), mul(binormal, Math.sin(angle)));
    const b = add(mul(radial, -Math.sin(angle)), mul(binormal, Math.cos(angle)));
    const w = typeof width === 'function' ? width(u) : width;
    const d = typeof depth === 'function' ? depth(u) : depth;
    return add(p, add(
      mul(n, w * signedPower(Math.cos(theta), power)),
      mul(b, d * signedPower(Math.sin(theta), power)),
    ));
  };
}

const MATERIALS = {
  chrome: { base: [0.89, 0.92, 0.96], metallic: 0.97, roughness: 0.13, exposure: 0.94 },
  machined: { base: [0.83, 0.86, 0.88], metallic: 0.88, roughness: 0.25, exposure: 1.02, brushed: 0.022 },
  graphite: { base: [0.022, 0.026, 0.022], metallic: 0.33, roughness: 0.38, exposure: 0.90 },
  liquid: { base: [0.79, 0.87, 1.0], metallic: 0.98, roughness: 0.11, exposure: 1.03 },
  aluminum: { base: [0.91, 0.90, 0.85], metallic: 0.66, roughness: 0.33, exposure: 1.06, brushed: 0.018 },
  pearl: { base: [0.96, 0.87, 0.83], metallic: 0.13, roughness: 0.26, exposure: 1.04, pearl: true },
  inset: { base: [0.095, 0.105, 0.11], metallic: 0.73, roughness: 0.29, exposure: 0.95 },
};

function aether() {
  const path = (u) => {
    const t = TAU * u;
    return [
      0.72 * (Math.sin(t) + 2 * Math.sin(2 * t)),
      0.72 * (Math.cos(t) - 2 * Math.cos(2 * t)),
      -0.83 * Math.sin(3 * t),
    ];
  };
  return [{
    name: 'TREFOIL / CONTINUOUS TUBE', nu: 320, nv: 72,
    material: 'chrome', evaluate: sweptTube(path, (u) => 0.325 + 0.025 * Math.cos(TAU * 3 * u)),
    ao: (u, v) => 0.84 + 0.16 * smoothstep(-1, 0.5, Math.cos(TAU * v)),
    wireU: 10, wireV: 6,
  }];
}

function mono() {
  const shape = (t, radius) => [
    radius * signedPower(Math.cos(t), 0.53),
    0.86 * radius * signedPower(Math.sin(t), 0.53),
  ];
  const body = (u, v) => {
    const radius = 1.055 + 0.12 * Math.sin(Math.PI * v) + 0.061 * Math.cos(TAU * 24 * v);
    const [x, z] = shape(TAU * u, radius);
    return [x, 3.48 * (v - 0.5), z];
  };
  const cap = (sign) => (u, v) => {
    const [x, z] = shape(TAU * u, 1.116 * (1 - v));
    return [x, sign * (1.74 + 0.035 * Math.sin(Math.PI * v)), z];
  };
  const rimPath = (u) => {
    const [x, z] = shape(TAU * u, 0.79);
    return [x, 1.781, z];
  };
  return [
    {
      name: '24 / PRECISION FINS', nu: 176, nv: 240, orientation: -1,
      evaluate: body, material: 'machined',
      ao: (u, v) => 0.73 + 0.27 * smoothstep(-0.75, 0.65, Math.cos(TAU * 24 * v)),
      wireU: 11, wireV: 10,
    },
    { name: 'UPPER PLATE', nu: 176, nv: 20, orientation: -1, poleNormal: [0, 1, 0], evaluate: cap(1), material: 'machined', wireU: 11, wireV: 5 },
    { name: 'LOWER PLATE', nu: 176, nv: 12, poleNormal: [0, -1, 0], evaluate: cap(-1), material: 'machined', wireU: 11, wireV: 4 },
    {
      name: 'RECESSED TOOL PATH', nu: 176, nv: 12,
      evaluate: sweptTube(rimPath, 0.026, 0.015, () => 0, 1, [0, 1, 0]), material: 'inset', wireU: 11, wireV: 4,
    },
  ];
}

function form() {
  const sheet = (u, v) => {
    const t = TAU * u;
    const q = 2 * v - 1;
    const pleat = (2 / Math.PI) * Math.asin(Math.sin(12 * t));
    const radius = 1.50 + 0.70 * q;
    return [
      radius * signedPower(Math.cos(t), 0.69),
      radius * signedPower(Math.sin(t), 0.69),
      0.53 * Math.cos(2 * t + 0.4) + 0.34 * pleat * (1 - 0.20 * q * q) + 0.28 * q * Math.sin(3 * t),
    ];
  };
  const edge = (side) => (u, v) => {
    const p = sheet(u, side);
    return [p[0], p[1], p[2] - 0.055 * v];
  };
  return [
    {
      name: 'FOLDED / PERFORATED SHELL', nu: 288, nv: 44,
      evaluate: sheet, material: 'graphite', twoSided: true, meshInk: true,
      ao: (u) => 0.79 + 0.21 * Math.abs(Math.sin(TAU * 12 * u)),
      wireU: 6, wireV: 4,
    },
    { name: 'OUTER CUT EDGE', nu: 288, nv: 2, evaluate: edge(1), material: 'graphite', twoSided: true, wireU: 12, wireV: 1 },
    { name: 'INNER CUT EDGE', nu: 288, nv: 2, evaluate: edge(0), material: 'graphite', twoSided: true, wireU: 12, wireV: 1 },
  ];
}

function flux() {
  return [2.20, 1.68, 1.17, 0.67].map((radius, index) => {
    const path = (u) => {
      const t = TAU * u;
      const r = radius * (1 + 0.047 * Math.cos(3 * t + 0.38));
      return [
        1.08 * r * Math.cos(t),
        r * Math.sin(t),
        0.29 * Math.sin(2 * t + index * 0.30) + 0.10 * Math.cos(3 * t) + index * 0.035,
      ];
    };
    return {
      name: `FLOW / ${String(index + 1).padStart(2, '0')}`, nu: 240, nv: 40,
      evaluate: sweptTube(path, 0.162, 0.205, (u) => 0.20 * Math.sin(TAU * 2 * u)),
      material: 'liquid', ao: (u, v) => 0.87 + 0.13 * Math.cos(TAU * v) ** 2,
      wireU: 12, wireV: 5,
    };
  });
}

function orbit() {
  const path = (u) => {
    const t = TAU * u;
    return [1.62 * Math.cos(t), 1.97 * Math.sin(t), 0.25 * Math.sin(2 * t)];
  };
  return [{
    name: 'ONE / TWISTED ORBIT', nu: 288, nv: 72,
    evaluate: sweptTube(path, 0.43, 0.155, (u) => TAU * u + 0.22 * Math.sin(TAU * 2 * u), 0.72),
    material: 'aluminum', ao: (u, v) => 0.91 + 0.09 * Math.cos(TAU * v) ** 2,
    wireU: 12, wireV: 6,
  }];
}

function soma() {
  const path = (u) => {
    const t = TAU * u;
    return [1.20 * Math.cos(t) + 0.20 * Math.cos(2 * t + 0.4), 1.43 * Math.sin(t), 0.31 * Math.sin(2 * t + 0.2)];
  };
  return [{
    name: 'SOFT / VOLUMETRIC MEMBRANE', nu: 288, nv: 88,
    evaluate: sweptTube(
      path,
      (u) => 0.56 + 0.13 * Math.cos(TAU * 3 * u + 0.45),
      (u) => 0.60 + 0.10 * Math.sin(TAU * 3 * u + 0.8),
      (u) => 0.27 * Math.sin(TAU * u),
    ),
    material: 'pearl', ao: (u, v) => 0.83 + 0.17 * smoothstep(-1, 0.6, Math.cos(TAU * v)),
    wireU: 12, wireV: 8,
  }];
}

const PROJECTS = [
  { slug: 'aether', title: 'AETHER', background: '#b84926', ink: '#f5dfcd', camera: [-0.48, 0.30, -0.25], detail: [-0.19, -0.44, 0.36], build: aether, note: 'POLISHED CHROME / CONTINUOUS FORM' },
  { slug: 'mono', title: 'MONO', background: '#deded9', ink: '#333735', camera: [0.31, -0.47, -0.16], detail: [0.57, 0.57, -0.28], build: mono, note: 'MACHINED ALUMINUM / 24 FINS' },
  { slug: 'form', title: 'FORM', background: '#c8e83a', ink: '#252b1c', camera: [-0.48, -0.39, -0.21], detail: [-0.70, 0.37, 0.25], build: form, note: 'FOLDED GRAPHITE / SPATIAL IDENTITY' },
  { slug: 'flux', title: 'FLUX', background: '#2141d9', ink: '#e4e9ff', camera: [0.50, -0.22, -0.31], detail: [0.80, 0.24, 0.13], build: flux, note: 'LIQUID METAL / WAVE INTERFERENCE' },
  { slug: 'orbit', title: 'ORBIT', background: '#9eafb8', ink: '#283b46', camera: [0.26, -0.50, -0.38], detail: [-0.20, 0.56, 0.25], build: orbit, note: 'BRUSHED ALUMINUM / A SINGLE REVOLUTION' },
  { slug: 'soma', title: 'SOMA', background: '#cfa2a5', ink: '#573b42', camera: [0.18, 0.28, -0.27], detail: [-0.43, -0.29, 0.31], build: soma, note: 'PEARLESCENT RESIN / ORGANIC VOLUME' },
];

/** Sample the surface and its differential normals, retaining UV construction. */
function buildMesh(descriptors) {
  return descriptors.map((surface) => {
    const vertices = [];
    const faces = [];
    const { nu, nv, evaluate, orientation = 1 } = surface;
    for (let i = 0; i <= nu; i++) {
      for (let j = 0; j <= nv; j++) {
        const u = i / nu;
        const v = j / nv;
        const p = evaluate(u, v);
        const n = j === nv && surface.poleNormal ? surface.poleNormal : normalAt(evaluate, u, v, orientation);
        if (![...p, ...n].every(Number.isFinite)) {
          throw new Error(`Non-finite geometry in ${surface.name} at ${i},${j}`);
        }
        vertices.push({ p, n, u, v, ao: surface.ao?.(u, v) ?? 1 });
      }
    }
    const face = (a, b, c, i, j) => {
      if (orientation < 0) [b, c] = [c, b];
      if (Math.hypot(...cross(sub(vertices[b].p, vertices[a].p), sub(vertices[c].p, vertices[a].p))) < 1e-10) return;
      faces.push({ indices: [a, b, c], i, j });
    };
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j;
        const b = (i + 1) * (nv + 1) + j;
        const c = a + 1;
        const d = b + 1;
        face(a, b, c, i, j);
        face(b, d, c, i, j);
      }
    }
    return { ...surface, vertices, faces };
  });
}

const KEY = normalize([-0.65, 0.95, 1.15]);
const FILL = normalize([0.9, 0.35, 0.7]);
const RIM = normalize([-0.2, 0.7, -0.9]);

/** A virtual photographic studio: broad softboxes, a ceiling strip, black flags. */
function studioReflection(r, tint, roughness) {
  const sky = smoothstep(-0.70, 0.95, r[1]);
  let color = [0.025, 0.030, 0.038].map((x, i) => mix(x, [0.48, 0.50, 0.53][i], sky));
  const floor = 1 - smoothstep(-0.55, 0.10, r[1]);
  color = color.map((x, i) => mix(x, tint[i] * 0.43 + 0.025, floor * 0.70));
  const front = smoothstep(-0.05, 0.38, r[2]);
  const softness = 1 + roughness * 1.5;
  const panel = (x, y, width, height) => Math.exp(
    -(Math.abs((r[0] - x) / (width * softness)) ** 6)
    -(Math.abs((r[1] - y) / (height * softness)) ** 6),
  ) * front;
  const left = panel(-0.56, 0.18, 0.17, 0.67);
  const right = panel(0.65, 0.19, 0.105, 0.58);
  const ceiling = Math.exp(-(((r[1] - 0.77) / (0.105 * softness)) ** 2)) * (0.6 + 0.4 * front);
  const blackFlag = panel(0.20, 0.05, 0.12, 0.72);
  color = color.map((x, i) => (
    x * (1 - blackFlag * 0.88)
    + left * [1.55, 1.50, 1.40][i]
    + right * [1.00, 1.12, 1.25][i]
    + ceiling * [0.95, 0.97, 1.02][i]
  ));
  return color;
}

function shade(vertex, material, tint) {
  let { n } = vertex;
  const view = normalize(sub([0, 0, CAMERA_DISTANCE], vertex.p));
  if (vertex.twoSided && dot(n, view) < 0) n = mul(n, -1);
  const facing = clamp(dot(n, view));
  const reflected = sub(mul(n, 2 * facing), view);
  const env = studioReflection(reflected, tint, material.roughness);
  const key = clamp(dot(n, KEY));
  const fill = clamp(dot(n, FILL));
  const rim = clamp(dot(n, RIM));
  const half = normalize(add(KEY, view));
  const specular = Math.max(0, dot(n, half)) ** mix(190, 24, material.roughness);
  const fresnel = 0.04 + 0.96 * (1 - facing) ** 5;
  const diffuse = 0.20 + 0.67 * key + 0.16 * fill;
  const ao = vertex.ao;
  const brush = material.brushed
    ? 1 + material.brushed * Math.sin(vertex.u * TAU * 460 + vertex.v * TAU * 7)
    : 1;
  const color = material.base.map((base, i) => {
    const body = base * diffuse * (1 - material.metallic) * ao;
    const reflectedLight = env[i] * mix(0.055 + fresnel * 0.52, base, material.metallic);
    const glint = specular * mix(0.42, 0.72, material.metallic);
    const edge = rim ** 4 * (1 - facing) * 0.14;
    let value = body + reflectedLight * (0.62 + 0.38 * ao) + glint + edge;
    if (material.pearl) {
      const phase = facing * 10 + vertex.u * 3.0;
      const interference = 0.5 + 0.5 * Math.cos(phase + [0.0, 2.1, 4.2][i]);
      value += (0.018 + 0.09 * (1 - facing) ** 1.6) * interference;
      value += base * 0.045 * rim;
    }
    return srgb(filmic(Math.max(0, value * brush * material.exposure)));
  });
  return color;
}

/** Identical framing is shared by cover, before, and after. Detail uses a new camera. */
function prepareScene(meshes, project, detail = false) {
  const [width, height] = detail ? DETAIL_SIZE : MAIN_SIZE;
  const angles = detail ? project.detail : project.camera;
  const tint = linear(hexColor(project.background));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const surfaces = meshes.map((mesh) => {
    const vertices = mesh.vertices.map((vertex) => {
      const p = rotate(vertex.p, angles);
      const n = rotate(vertex.n, angles);
      const perspective = CAMERA_DISTANCE / (CAMERA_DISTANCE - p[2]);
      const q = [p[0] * perspective, -p[1] * perspective];
      minX = Math.min(minX, q[0]);
      maxX = Math.max(maxX, q[0]);
      minY = Math.min(minY, q[1]);
      maxY = Math.max(maxY, q[1]);
      const prepared = { ...vertex, p, n, q, twoSided: mesh.twoSided };
      prepared.color = shade(prepared, MATERIALS[mesh.material], tint);
      return prepared;
    });
    return { ...mesh, vertices };
  });
  const zoom = detail ? 1.43 : 1;
  const scale = Math.min(width * 0.72 / (maxX - minX), height * 0.70 / (maxY - minY)) * zoom;
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const offsetX = width * (detail ? 0.46 : 0.50);
  const offsetY = height * (detail ? 0.52 : 0.485);
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const faces = [];
  for (const surface of surfaces) {
    for (const vertex of surface.vertices) {
      vertex.screen = [offsetX + (vertex.q[0] - centerX) * scale, offsetY + (vertex.q[1] - centerY) * scale];
      bounds[0] = Math.min(bounds[0], vertex.screen[0]);
      bounds[1] = Math.min(bounds[1], vertex.screen[1]);
      bounds[2] = Math.max(bounds[2], vertex.screen[0]);
      bounds[3] = Math.max(bounds[3], vertex.screen[1]);
    }
    for (const face of surface.faces) {
      const vertices = face.indices.map((i) => surface.vertices[i]);
      const centroid = mul(add(add(vertices[0].p, vertices[1].p), vertices[2].p), 1 / 3);
      const faceNormal = normalize(cross(sub(vertices[1].p, vertices[0].p), sub(vertices[2].p, vertices[0].p)));
      const visible = surface.twoSided || dot(faceNormal, sub([0, 0, CAMERA_DISTANCE], centroid)) > 0;
      if (visible) faces.push({ vertices, depth: centroid[2], meshInk: surface.meshInk, i: face.i, j: face.j });
    }
  }
  // Painter's algorithm: the camera looks down -Z, so distant faces draw first.
  faces.sort((a, b) => a.depth - b.depth);
  return { width, height, surfaces, faces, bounds, project, detail };
}

// A fitted luminance gradient keeps macro-crop highlights continuous.
function trianglePaint(vertices, id, gradients) {
  const colors = vertices.map((v) => v.color);
  const values = colors.map(luma);
  const lo = values.indexOf(Math.min(...values));
  const hi = values.indexOf(Math.max(...values));
  const points = vertices.map((v) => v.screen);
  const dx1 = points[1][0] - points[0][0];
  const dy1 = points[1][1] - points[0][1];
  const dx2 = points[2][0] - points[0][0];
  const dy2 = points[2][1] - points[0][1];
  const determinant = dx1 * dy2 - dx2 * dy1;
  if (values[hi] - values[lo] < 0.021 || Math.abs(determinant) < 0.70) {
    return rgb([0, 1, 2].map((i) => (colors[0][i] + colors[1][i] + colors[2][i]) / 3));
  }
  const gx = ((values[1] - values[0]) * dy2 - (values[2] - values[0]) * dy1) / determinant;
  const gy = (dx1 * (values[2] - values[0]) - dx2 * (values[1] - values[0])) / determinant;
  const squared = gx * gx + gy * gy;
  if (squared < 1e-12) return rgb(colors[0]);
  const start = (values[lo] - values[0]) / squared;
  const end = (values[hi] - values[0]) / squared;
  gradients.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(points[0][0] + gx * start)}" y1="${f(points[0][1] + gy * start)}" x2="${f(points[0][0] + gx * end)}" y2="${f(points[0][1] + gy * end)}"><stop stop-color="${rgb(colors[lo])}"/><stop offset="1" stop-color="${rgb(colors[hi])}"/></linearGradient>`);
  return `url(#${id})`;
}

function beautyArtwork(scene) {
  const gradients = [];
  const polygons = [];
  for (let i = 0; i < scene.faces.length; i++) {
    const face = scene.faces[i];
    const paint = trianglePaint(face.vertices, `s${i}`, gradients);
    const points = face.vertices.map((v) => v.screen.map(f).join(',')).join(' ');
    // A subpixel same-color stroke seals rasterizer seams without visible edges.
    polygons.push(`<polygon points="${points}" fill="${paint}" stroke="${paint}" stroke-width="0.38" stroke-linejoin="round"/>`);
    if (face.meshInk) {
      const c = face.vertices[0].color.map((x) => clamp(x * 1.14 + 0.025));
      polygons.push(`<polygon points="${points}" fill="none" stroke="${rgb(c)}" stroke-opacity="0.40" stroke-width="0.30"/>`);
    }
  }
  return { definitions: gradients.join(''), body: polygons.join('') };
}

function wireframeArtwork(scene) {
  const back = [];
  const front = [];
  const silhouette = [];
  for (const face of scene.faces) {
    silhouette.push(`<polygon points="${face.vertices.map((v) => v.screen.map(f).join(',')).join(' ')}"/>`);
  }
  for (const surface of scene.surfaces) {
    const { nu, nv, wireU = 12, wireV = 6, vertices } = surface;
    const segment = (a, b) => {
      const n = normalize(add(a.n, b.n));
      const center = mul(add(a.p, b.p), 0.5);
      const facing = surface.twoSided || dot(n, sub([0, 0, CAMERA_DISTANCE], center)) > 0;
      (facing ? front : back).push(`M${a.screen.map(f).join(' ')}L${b.screen.map(f).join(' ')}`);
    };
    for (let i = 0; i <= nu; i++) {
      for (let j = 0; j <= nv; j++) {
        const index = i * (nv + 1) + j;
        if (i < nu && j % wireV === 0) segment(vertices[index], vertices[index + nv + 1]);
        if (j < nv && i % wireU === 0) segment(vertices[index], vertices[index + 1]);
      }
    }
  }
  const { ink } = scene.project;
  const [left, top, right, bottom] = scene.bounds;
  const y = bottom + 36;
  const x = right + 30;
  const dimensions = `<g fill="none" stroke="${ink}" stroke-width="0.7" opacity="0.42"><path d="M${f(left)} ${f(y - 10)}v20M${f(right)} ${f(y - 10)}v20M${f(left)} ${f(y)}H${f(right)}M${f(x - 9)} ${f(top)}h18M${f(x - 9)} ${f(bottom)}h18M${f(x)} ${f(top)}V${f(bottom)}"/><path d="M${f(left - 8)} ${f(y + 8)}l16 -16M${f(right - 8)} ${f(y + 8)}l16 -16"/></g>`;
  return {
    definitions: '',
    body: `<g fill="${ink}" fill-opacity="0.055">${silhouette.join('')}</g><path d="${back.join('')}" fill="none" stroke="${ink}" stroke-width="0.65" stroke-opacity="0.15" stroke-dasharray="2.5 3.5"/><path d="${front.join('')}" fill="none" stroke="${ink}" stroke-width="0.82" stroke-opacity="0.75"/>${dimensions}`,
  };
}

function backdrop(scene, construction) {
  const { width: w, height: h, bounds, project, detail } = scene;
  const bg = hexColor(project.background);
  const light = rgb(bg.map((x) => mix(x, 1, 0.10)));
  const dark = rgb(bg.map((x) => x * 0.89));
  const sx = (bounds[0] + bounds[2]) * 0.5 + w * 0.02;
  const sy = detail ? h * 0.91 : Math.min(h * 0.865, bounds[3] + h * 0.032);
  const rx = Math.min(w * 0.28, (bounds[2] - bounds[0]) * 0.41);
  const ry = h * (detail ? 0.037 : 0.025);
  const grid = [];
  if (construction) {
    const step = 52;
    for (let x = 24; x < w; x += step) grid.push(`M${x} 74V${h - 84}`);
    for (let y = 91; y < h - 80; y += step) grid.push(`M38 ${y}H${w - 38}`);
  }
  return {
    definitions: `<radialGradient id="backdrop" cx="37%" cy="27%" r="86%"><stop stop-color="${light}"/><stop offset="0.63" stop-color="${project.background}"/><stop offset="1" stop-color="${dark}"/></radialGradient><radialGradient id="floorShadow"><stop stop-color="#10131a" stop-opacity="${construction ? '0.12' : '0.32'}"/><stop offset="0.42" stop-color="#10131a" stop-opacity="${construction ? '0.06' : '0.18'}"/><stop offset="1" stop-color="#10131a" stop-opacity="0"/></radialGradient><filter id="softShadow" x="-40%" y="-150%" width="180%" height="400%"><feGaussianBlur stdDeviation="${f(h * 0.012)}"/></filter>`,
    body: `<rect width="${w}" height="${h}" fill="url(#backdrop)"/>${construction ? `<path d="${grid.join('')}" stroke="${project.ink}" stroke-opacity="0.060" stroke-width="0.65" fill="none"/>` : ''}<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#floorShadow)" filter="url(#softShadow)"/><ellipse cx="${f(sx)}" cy="${f(sy + 4)}" rx="${f(rx * 0.68)}" ry="${f(ry * 0.38)}" fill="url(#floorShadow)" opacity="${construction ? '0.1' : '0.36'}"/>`,
  };
}

function editorial(scene, variant, index) {
  const { width: w, height: h, project } = scene;
  const inset = 42;
  const number = String(index + 1).padStart(2, '0');
  const status = variant === 'before' ? '01 / CONSTRUCTION' : variant === 'detail' ? '03 / MATERIAL DETAIL' : variant === 'after' ? '02 / SHADED SURFACE' : 'OBJECT STUDIES / VOL. 01';
  const secondary = variant === 'before' ? 'PARAMETRIC SURFACE / CONTROL ISOCURVES' : project.note;
  return `<g fill="${project.ink}" font-family="'Courier New',monospace" font-size="11" font-weight="400" letter-spacing="1.8"><text x="${inset}" y="43">KINETIX / MATERIAL STUDY</text><text x="${w - inset}" y="43" text-anchor="end">${number} — 06</text><text x="${inset}" y="${h - 54}" font-size="16" letter-spacing="3.3">${project.title}</text><text x="${inset}" y="${h - 32}" font-size="8" letter-spacing="1.4" opacity="0.73">${secondary}</text><text x="${w - inset}" y="${h - 38}" text-anchor="end" font-size="9" letter-spacing="1.4">${status}</text></g><g stroke="${project.ink}" stroke-width="0.75" opacity="0.52"><path d="M${inset} 60h18M${inset} 60v6M${w - inset} 60h-18M${w - inset} 60v6"/></g>`;
}

function composeSvg(scene, artwork, variant, index) {
  const background = backdrop(scene, variant === 'before');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${scene.width} ${scene.height}"><title>${scene.project.title} — KINETIX / MATERIAL STUDY</title><desc>Procedural ${variant === 'before' ? 'wireframe construction' : 'studio-lit sculpture'}; original mathematical geometry generated locally.</desc><defs>${background.definitions}${artwork.definitions}</defs>${background.body}${artwork.body}${editorial(scene, variant, index)}</svg>`;
}

/** Xorshift32 grain is independent of locale, wall clock, and platform RNG. */
function makeGrain(width, height, seed) {
  const data = Buffer.allocUnsafe(width * height * 4);
  let state = seed >>> 0 || 1;
  for (let i = 0; i < data.length; i += 4) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const gray = 44 + ((state >>> 0) % 168);
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
    data[i + 3] = 13;
  }
  return data;
}

async function saveArtwork(sharp, scene, artwork, variant, index, grain) {
  const svg = composeSvg(scene, artwork, variant, index);
  const output = resolve(OUTPUT, `${scene.project.slug}-${variant}.webp`);
  // 1.5x SVG supersampling keeps both silhouettes and fine typography crisp.
  const image = await sharp(Buffer.from(svg), { density: 108, limitInputPixels: 40_000_000 })
    .resize(scene.width, scene.height, { kernel: 'lanczos3' })
    .composite([{
      input: grain,
      raw: { width: scene.width, height: scene.height, channels: 4 },
      blend: 'soft-light',
    }])
    .removeAlpha()
    .webp({ quality: 94, effort: 6, smartSubsample: true })
    .toBuffer();
  await writeFile(output, image);
  console.log(`${scene.project.slug}-${variant}.webp  ${scene.width}×${scene.height}  ${(image.length / 1024).toFixed(0)} KB`);
}

async function main() {
  let sharp;
  try {
    ({ default: sharp } = await import('sharp'));
  } catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND') {
      throw new Error('The artwork generator needs sharp. Finish installing project dependencies, then run npm run art.', { cause: error });
    }
    throw error;
  }
  // Sequential rendering and a modest libvips cache bound peak memory use.
  sharp.cache({ memory: 64, files: 0, items: 32 });
  sharp.concurrency(2);
  await mkdir(OUTPUT, { recursive: true });
  console.log('KINETIX // LAB — rendering six original material studies');
  for (const [index, project] of PROJECTS.entries()) {
    const meshes = buildMesh(project.build());
    const scene = prepareScene(meshes, project);
    const beauty = beautyArtwork(scene);
    const grain = makeGrain(...MAIN_SIZE, 0x6b696e65 + index * 911);
    await saveArtwork(sharp, scene, beauty, 'cover', index, grain);
    await saveArtwork(sharp, scene, wireframeArtwork(scene), 'before', index, grain);
    await saveArtwork(sharp, scene, beauty, 'after', index, grain);
    const detail = prepareScene(meshes, project, true);
    await saveArtwork(
      sharp, detail, beautyArtwork(detail), 'detail', index,
      makeGrain(...DETAIL_SIZE, 0x6c616200 + index * 911),
    );
  }
  console.log(`Finished: 24 local WebP images in ${OUTPUT}`);
}

main().catch((error) => {
  console.error('Artwork generation failed:', error.message);
  process.exitCode = 1;
});
