// The Hiring Map: finding places, choosing the map view and drawing the map as an SVG.
// Map data (lib/geo-uk.json) is Natural Earth (coast, roads, built-up areas, counties) trimmed to the
// UK and Ireland, plus the GeoNames towns list, so nothing is looked up on the internet.
import GEO from "./geo-uk.json";

const clean = (s) => String(s || "").trim();
const key = (s) => clean(s).toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").replace(/^the /, "");

// Regions people write that aren't a single town or county: [west, south, east, north].
const REGIONS = {
  "united kingdom": [-8.2, 49.9, 1.8, 58.7], uk: [-8.2, 49.9, 1.8, 58.7], "great britain": [-6.3, 49.9, 1.8, 58.7],
  britain: [-6.3, 49.9, 1.8, 58.7], gb: [-6.3, 49.9, 1.8, 58.7], "uk & ireland": [-10.7, 49.9, 1.8, 58.7],
  england: [-6.4, 49.9, 1.8, 55.8], scotland: [-7.7, 54.6, -0.7, 60.9], wales: [-5.4, 51.3, -2.6, 53.5],
  "northern ireland": [-8.2, 54.0, -5.4, 55.4], ireland: [-10.7, 51.4, -5.9, 55.4], "republic of ireland": [-10.7, 51.4, -5.9, 55.4],
  "north east": [-2.7, 54.4, -1.0, 55.8], "north east england": [-2.7, 54.4, -1.0, 55.8],
  "north west": [-3.7, 52.9, -2.0, 55.2], "north west england": [-3.7, 52.9, -2.0, 55.2],
  yorkshire: [-2.6, 53.3, 0.2, 54.6], "yorkshire and the humber": [-2.6, 53.3, 0.2, 54.6], "yorkshire & the humber": [-2.6, 53.3, 0.2, 54.6],
  "south yorkshire": [-1.85, 53.3, -0.85, 53.67], "west yorkshire": [-2.2, 53.52, -1.2, 54.0], "north yorkshire": [-2.6, 53.6, -0.2, 54.6],
  "east yorkshire": [-1.1, 53.55, 0.15, 54.2], humberside: [-1.1, 53.4, 0.15, 54.2],
  "east midlands": [-2.1, 52.0, 0.4, 53.6], "west midlands": [-3.3, 51.8, -1.2, 53.2], midlands: [-3.3, 51.8, 0.4, 53.6],
  "east of england": [-0.8, 51.4, 1.8, 53.0], "east anglia": [-0.5, 51.9, 1.8, 53.0],
  london: [-0.52, 51.28, 0.34, 51.7], "greater london": [-0.52, 51.28, 0.34, 51.7], "home counties": [-1.2, 51.2, 0.6, 52.1],
  "south east": [-1.95, 50.7, 1.45, 52.2], "south west": [-5.75, 49.9, -1.5, 52.1], south: [-5.75, 49.9, 1.45, 52.2],
  "south coast": [-5.0, 50.0, 1.4, 51.0], north: [-3.7, 53.3, 0.2, 55.8], "north of england": [-3.7, 53.3, 0.2, 55.8],
  "the north": [-3.7, 53.3, 0.2, 55.8], "central scotland": [-4.8, 55.6, -3.0, 56.4], "highlands": [-6.3, 56.5, -3.3, 58.7],
};
// Places that have no spot on a map: they're shown in the corner with an arrow into the map.
const OFF_MAP = /^(remote|home[- ]?based|work from home|wfh|national|nationwide|national travel|national role|uk[- ]?wide|field[- ]?based|various|multiple|hybrid)\b/i;

let PLACES = null;
function places() {
  if (PLACES) return PLACES;
  PLACES = new Map();
  for (const [name, lat, lon] of GEO.places) {
    const k = key(name);
    if (!PLACES.has(k)) PLACES.set(k, [lon, lat]);
  }
  return PLACES;
}

// "Sheffield", "Leeds, West Yorkshire", "The Midlands" -> { kind: "point"|"area"|"off"|"unknown", lon, lat, bbox }
export function findPlace(raw) {
  const text = clean(raw);
  if (!text) return { kind: "unknown" };
  if (OFF_MAP.test(text)) return { kind: "off" };
  const tries = [text, text.split(/[,(/]/)[0], text.replace(/\b(area|region|based|city centre|centre|town)\b/gi, "")];
  for (const t of tries) {
    const k = key(t);
    if (!k) continue;
    const r = REGIONS[k] || GEO.areas[k] || GEO.areas[k.replace(/^county /, "")];
    if (r && (r[2] - r[0] > 0.05 || r[3] - r[1] > 0.05)) return { kind: "area", bbox: r, lon: (r[0] + r[2]) / 2, lat: (r[1] + r[3]) / 2 };
    const p = places().get(k);
    if (p) return { kind: "point", lon: p[0], lat: p[1] };
    if (r) return { kind: "point", lon: r[0], lat: r[1] };
  }
  return { kind: "unknown" };
}

// One role per line: "Location | Job title | Salary". Roles at the same location share a pin number.
export function parseRoles(text) {
  const rows = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 11);
  const pins = [];
  const roles = rows.map((line) => {
    const [loc = "", title = "", salary = ""] = line.split("|").map((s) => s.trim());
    const k = key(loc);
    let pin = pins.find((p) => p.key === k);
    if (!pin) { pin = { key: k, label: loc, n: pins.length + 1, at: findPlace(loc) }; pins.push(pin); }
    return { title, salary, n: pin.n };
  });
  return { roles, pins };
}

// ---- projection -------------------------------------------------------------------------------
const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * (180 / Math.PI);

// The map view: the area typed in, or (by default) fitted to the pins, kept to the right of the
// role list. Returns a function from [lon, lat] to page pixels.
export function makeView({ area, pins, fit = true }) {
  let box = null;
  const add = (w, s, e, n) => { box = box ? [Math.min(box[0], w), Math.min(box[1], s), Math.max(box[2], e), Math.max(box[3], n)] : [w, s, e, n]; };
  const onMap = (pins || []).filter((p) => p.at.kind === "point" || p.at.kind === "area");
  if (fit && onMap.length) onMap.forEach((p) => add(p.at.lon, p.at.lat, p.at.lon, p.at.lat));
  else {
    const a = findPlace(area || "United Kingdom");
    if (a.kind === "area") add(...a.bbox);
    else if (a.kind === "point") add(a.lon - 0.45, a.lat - 0.28, a.lon + 0.45, a.lat + 0.28);
    else add(...REGIONS.uk);
  }
  // Never closer than about 50 miles across, so a single town still shows its surroundings.
  let [w, s, e, n] = box;
  const minLon = 1.4, minLat = 0.9;
  if (e - w < minLon) { const c = (w + e) / 2; w = c - minLon / 2; e = c + minLon / 2; }
  if (n - s < minLat) { const c = (s + n) / 2; s = c - minLat / 2; n = c + minLat / 2; }
  // Room round the pins for their labels.
  const pw = (e - w) * 0.18, ph = (n - s) * 0.12;
  w -= pw; e += pw * 1.6; s -= ph; n += ph;
  // Fit into the space right of the role list (x 470-1040, y 70-1020), keeping the shape.
  const X0 = 470, X1 = 1040, Y0 = 70, Y1 = 1020;
  const my0 = mercY(s), my1 = mercY(n);
  const k = Math.min((X1 - X0) / (e - w), (Y1 - Y0) / (my1 - my0));
  const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, clon = (w + e) / 2, cmy = (my0 + my1) / 2;
  const project = (lon, lat) => [cx + (lon - clon) * k, cy - (mercY(lat) - cmy) * k];
  return { project, scale: k };
}

// ---- the map as SVG -----------------------------------------------------------------------------
const path = (pts, project, close) => {
  let d = "";
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = project(pts[i][0], pts[i][1]);
    d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return close ? d + "Z" : d;
};
const visible = (pts, project) => pts.some(([lo, la]) => {
  const [x, y] = project(lo, la);
  return x > -200 && x < 1280 && y > -200 && y < 1550;
});

export function mapSvg(view) {
  const { project, scale } = view;
  const land = GEO.land.filter((r) => visible(r, project)).map((r) => path(r, project, true)).join("");
  const urban = scale > 250 ? GEO.urban.filter((r) => visible(r, project)).map((r) => path(r, project, true)).join("") : "";
  const roads = GEO.roads.filter((r) => visible(r, project)).map((r) => path(r, project, false)).join("");
  const glow = 0.035;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
<defs><filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="11.85"/><feOffset dx="11" dy="11"/><feComponentTransfer><feFuncA type="linear" slope="0.72"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="c"><path d="${land}" fill-rule="evenodd"/></clipPath></defs>
<g filter="url(#s)"><path d="${land}" fill="#1b1b1b" fill-rule="evenodd"/></g>
<path d="${land}" fill="#ffffff" fill-opacity="0.04" fill-rule="evenodd"/>
<g clip-path="url(#c)">
${urban ? `<path d="${urban}" fill="#BAE400" fill-opacity="${glow}"/>` : ""}
<path d="${roads}" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/>
</g>
<path d="${land}" fill="none" stroke="#BAE400" stroke-opacity="0.45" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;
}

// Where each pin and its label go. Labels sit to the right of the dot and move down (or to the
// left) when they would cover another label.
export function placePins(pins, view) {
  const out = [];
  const taken = [];
  const hit = (b) => taken.some((t) => b.x < t.x + t.w && b.x + b.w > t.x && b.y < t.y + t.h && b.y + b.h > t.y);
  const width = (label) => 35 + Math.ceil(label.length * 13.2);
  let off = 0;
  // Off-map ones ("Remote") stack in the bottom right, above the logo line, with an arrow into the map.
  for (const p of pins.filter((p) => p.at.kind === "off" || p.at.kind === "unknown")) {
    const w = width(p.label);
    const y = 1059 - off * 40;
    out.push({ ...p, x: Math.min(843, 1030 - w), y, off: true, w });
    taken.push({ x: Math.min(843, 1030 - w) - 4, y: y - 4, w: w + 8, h: 33 });
    off++;
  }
  const on = pins.filter((p) => p.at.kind === "point" || p.at.kind === "area");
  const pts = on.map((p) => ({ p, xy: view.project(p.at.lon, p.at.lat) })).sort((a, b) => a.xy[1] - b.xy[1]);
  for (const { p, xy } of pts) {
    const w = width(p.label);
    let x = Math.round(xy[0] - 12.5), y = Math.round(xy[1] - 12.5);
    let best = null;
    for (let step = 0; step < 14 && !best; step++) {
      for (const dx of [0, -(w - 25)]) {
        const dy = step === 0 ? 0 : (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 32;
        const b = { x: x + dx - 4, y: y + dy - 4, w: w + 8, h: 33 };
        if (b.x >= 455 && b.x + b.w <= 1075 && !hit(b)) { best = { x: x + dx, y: y + dy, dot: [xy[0], xy[1]] }; break; }
      }
    }
    if (!best) best = { x: Math.min(x, 1075 - w), y, dot: [xy[0], xy[1]] };
    taken.push({ x: best.x - 4, y: best.y - 4, w: w + 8, h: 33 });
    out.push({ ...p, ...best, w, flipped: best.x < x });
  }
  return { pins: out, offCount: off };
}
