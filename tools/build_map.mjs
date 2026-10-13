#!/usr/bin/env node
// Génère src/map/europe.generated.ts (build ponctuel, à relancer seulement si le cadrage change).
//   node tools/build_map.mjs
//
// Données : Natural Earth (domaine public, https://www.naturalearthdata.com/) via le paquet
// npm `world-atlas` (countries-50m). Projection : conique conforme de Lambert (d3-geo).
// Simplification : Douglas-Peucker par arc topologique (les frontières communes restent jointives).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { geoConicConformal, geoPath } from 'd3-geo';

const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
const OUT = new URL('../src/map/europe.generated.ts', import.meta.url);

const W = 800; // largeur du viewBox
const PAD = 14;
const TOL = 0.45; // tolérance (unités viewBox) pour les 26 pays
const TOL_CTX = 1.6; // tolérance pour le fond
const MIN_AREA = 2.5; // anneaux plus petits ignorés (sauf Malte)

// code ISO 3166-1 numérique -> code projet
const ISO = {
  276: 'DE', 100: 'BG', 191: 'HR', 208: 'DK', 724: 'ES', 233: 'EE', 246: 'FI', 250: 'FR', 300: 'GR',
  348: 'HU', 352: 'IS', 380: 'IT', 428: 'LV', 440: 'LT', 442: 'LU', 470: 'MT', 578: 'NO', 528: 'NL',
  616: 'PL', 620: 'PT', 642: 'RO', 703: 'SK', 705: 'SI', 752: 'SE', 203: 'CZ', 756: 'CH',
};
const CODES = Object.values(ISO);

// Points d'ancrage des pastilles [lon, lat] quand le centroïde calculé est mal placé.
const ANCHOR_GEO = {
  NO: [9.2, 61.2], FR: [2.6, 46.8], HR: [17.6, 45.3], DK: [9.4, 56.0], GR: [22.2, 39.4],
  PT: [-8.0, 39.6], ES: [-3.7, 40.2], SE: [15.5, 61.0], FI: [26.5, 63.5], NL: [5.5, 52.25],
  CH: [8.2, 46.85], LU: [6.1, 49.78], MT: [14.4, 35.9], IT: [12.2, 42.6], IS: [-18.8, 64.9],
  EE: [25.6, 58.7], SI: [14.8, 46.1], SK: [19.5, 48.7], BG: [25.3, 42.7],
};

const projection = geoConicConformal().parallels([40, 62]).rotate([-10, 0]).center([0, 52]);

// --- décodage des arcs (lon/lat) --------------------------------------------------------
const { scale: [kx, ky], translate: [tx, ty] } = topo.transform;
const arcsLL = topo.arcs.map((arc) => {
  let x = 0, y = 0;
  return arc.map(([dx, dy]) => [(x += dx) * kx + tx, (y += dy) * ky + ty]);
});
const geoms = topo.objects.countries.geometries;

function ringsOf(g) {
  const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
  return polys.flatMap((p) => p.map((r) => r));
}
const arcSeq = (idx) => idx.map((i) => (i >= 0 ? [i, false] : [~i, true]));

// --- filtre géographique des anneaux (écarte DOM-TOM, Canaries, Açores, Svalbard...) ----
function ringGeo(ringIdx) {
  const pts = arcSeq(ringIdx).flatMap(([i]) => arcsLL[i]);
  let a = 180, b = -180, c = 90, d = -90;
  for (const [lo, la] of pts) { a = Math.min(a, lo); b = Math.max(b, lo); c = Math.min(c, la); d = Math.max(d, la); }
  return { lon: (a + b) / 2, lat: (c + d) / 2 };
}
const inRegion = ({ lon, lat }) => lon > -25 && lon < 45 && lat > 33 && lat < 72;
const inCore = ({ lon, lat }) => lon > -25 && lon < 35 && lat > 33 && lat < 72;

// Étape 1 : anneaux retenus
const items = []; // { code|null, rings: number[][] }
for (const g of geoms) {
  const code = ISO[g.id] ?? null;
  const rings = ringsOf(g).filter((r) => (code ? inCore(ringGeo(r)) : inRegion(ringGeo(r))));
  if (rings.length) items.push({ code, name: g.properties.name, rings });
}
for (const c of CODES) if (!items.some((i) => i.code === c)) throw new Error(`Pays absent des données : ${c}`);

// --- cadrage sur les 26 pays -------------------------------------------------------------
const fitGeom = {
  type: 'MultiPoint',
  coordinates: items.filter((i) => i.code).flatMap((i) => i.rings.flatMap((r) => arcSeq(r).flatMap(([a]) => arcsLL[a]))),
};
projection.fitWidth(W - 2 * PAD, fitGeom);
const [ox, oy] = projection.translate();
projection.translate([ox + PAD, oy + PAD]);
const [[, y0], [, y1]] = geoPath(projection).bounds(fitGeom);
const H = Math.ceil(y1 + PAD + 14); // marge basse pour la pastille de Malte
void y0;

// --- projection + simplification par arc ------------------------------------------------
const fineArcs = new Set();
for (const it of items) if (it.code) for (const r of it.rings) for (const [i] of arcSeq(r)) fineArcs.add(i);

function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  const t2 = tol * tol;
  while (stack.length) {
    const [s, e] = stack.pop();
    const [ax, ay] = pts[s], [bx, by] = pts[e];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let md = -1, mi = -1;
    for (let i = s + 1; i < e; i++) {
      const [px, py] = pts[i];
      let d;
      if (l2 === 0) d = (px - ax) ** 2 + (py - ay) ** 2;
      else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
        d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
      }
      if (d > md) { md = d; mi = i; }
    }
    if (md > t2) { keep[mi] = 1; stack.push([s, mi], [mi, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const arcCache = new Map();
function simpArc(i) {
  if (!arcCache.has(i)) {
    const p = arcsLL[i].map((ll) => projection(ll)).filter(Boolean);
    arcCache.set(i, dp(p, fineArcs.has(i) ? TOL : TOL_CTX));
  }
  return arcCache.get(i);
}
function buildRing(ringIdx) {
  const out = [];
  for (const [i, rev] of arcSeq(ringIdx)) {
    const a = rev ? [...simpArc(i)].reverse() : simpArc(i);
    out.push(...(out.length ? a.slice(1) : a));
  }
  return out;
}
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + (p[0] * q[1] - q[0] * p[1]); }, 0) / 2;

// Découpe d'un anneau sur le rectangle du viewBox (Sutherland-Hodgman), pour le fond.
function clip(ring, m = 6) {
  const edges = [
    (p) => p[0] >= -m, (p) => p[0] <= W + m, (p) => p[1] >= -m, (p) => p[1] <= H + m,
  ];
  const inter = [
    (a, b) => [-m, a[1] + ((b[1] - a[1]) * (-m - a[0])) / (b[0] - a[0])],
    (a, b) => [W + m, a[1] + ((b[1] - a[1]) * (W + m - a[0])) / (b[0] - a[0])],
    (a, b) => [a[0] + ((b[0] - a[0]) * (-m - a[1])) / (b[1] - a[1]), -m],
    (a, b) => [a[0] + ((b[0] - a[0]) * (H + m - a[1])) / (b[1] - a[1]), H + m],
  ];
  let poly = ring;
  for (let k = 0; k < 4 && poly.length; k++) {
    const res = [];
    for (let i = 0; i < poly.length; i++) {
      const cur = poly[i], prev = poly[(i + poly.length - 1) % poly.length];
      const ci = edges[k](cur), pi = edges[k](prev);
      if (ci) { if (!pi) res.push(inter[k](prev, cur)); res.push(cur); }
      else if (pi) res.push(inter[k](prev, cur));
    }
    poly = res;
  }
  return poly;
}

const fmt = (n) => String(Math.round(n * 10) / 10);
const toD = (ring) => `M${ring.map((p) => `${fmt(p[0])} ${fmt(p[1])}`).join(' ')}Z`;

const paths = {}, centroids = {}, ctx = [];
const ranks = {};
for (const it of items) {
  let ds = [];
  let best = null;
  for (const r of it.rings) {
    let ring = buildRing(r);
    const a = Math.abs(area(ring));
    if (it.code) {
      if (a < MIN_AREA && it.code !== 'MT') continue;
      ds.push(toD(ring));
      if (!best || a > best.a) best = { a, ring };
    } else {
      ring = clip(ring);
      if (ring.length < 3 || Math.abs(area(ring)) < 4) continue;
      ds.push(toD(ring));
    }
  }
  if (it.code) {
    paths[it.code] = ds.join('');
    // centroïde du plus grand anneau (formule de l'aire signée)
    const r = best.ring; let A = 0, cx = 0, cy = 0;
    r.forEach((p, i) => { const q = r[(i + 1) % r.length]; const f = p[0] * q[1] - q[0] * p[1]; A += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f; });
    centroids[it.code] = { x: cx / (3 * A), y: cy / (3 * A) };
    const g = ANCHOR_GEO[it.code];
    if (g) { const [x, y] = projection(g); centroids[it.code] = { x, y }; }
    ranks[it.code] = ds.length;
  } else if (ds.length) ctx.push(ds.join(''));
}

const order = [...CODES].sort();
const rec = (o, f) => order.map((c) => `  ${c}: ${f(o[c])},`).join('\n');
const src = `/* eslint-disable */
// FICHIER GÉNÉRÉ par tools/build_map.mjs : ne pas éditer à la main (relancer le script).
// Données géographiques : Natural Earth (domaine public, naturalearthdata.com), via le paquet npm
// world-atlas (countries-50m). Projection conique conforme de Lambert, simplification Douglas-Peucker.
// Les centroïdes (points d'ancrage des pastilles) viennent de ANCHOR_GEO dans le script de build.
import type { CountryCode } from '../types';

export const VIEWBOX = { width: ${W}, height: ${H} } as const;

export const COUNTRY_PATHS: Record<CountryCode, string> = {
${rec(paths, (d) => JSON.stringify(d))}
};

export const COUNTRY_CENTROIDS: Record<CountryCode, { x: number; y: number }> = {
${rec(centroids, (p) => `{ x: ${fmt(p.x)}, y: ${fmt(p.y)} }`)}
};

export const CONTEXT_PATH: string = ${JSON.stringify(ctx.join(''))};
`;
writeFileSync(OUT, src);
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1);
console.log(`viewBox ${W}x${H} ; fichier ${kb(src)} Ko ; fond ${kb(ctx.join(''))} Ko`);
console.log('sous-chemins par pays :', JSON.stringify(ranks));
