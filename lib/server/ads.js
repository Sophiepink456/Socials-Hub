// Branded ads for the first tile on the Branded Campaigns page.
// The ads live in a Google Drive folder. A small Google Apps Script web app
// (see docs/branded-ads-apps-script.gs) lists the folder and hands over files,
// so anything new dropped in the folder shows up here automatically.
// File names don't always say who the ad is for, so Claude reads each new ad
// once to find the client and job title; those labels are kept in storage.
import sharp from "sharp";
import { getSettings } from "./settings";
import { saveJson, loadLatestJson, putFile, readFile, fileUrl, hasStore } from "./store";
import { askClaude, parseJson, hasClaude } from "./claude";

const LABELS = "branded-ads";
const OVERRIDES = "branded-ads-names"; // names typed in on the Settings page; these always win
const FILES = "branded-ads-files"; // the last list from Drive, so the picker can show it straight away
const WARM = "branded-ads-warm"; // ads already copied into the hub, so choosing one is instant

async function scriptUrl() {
  const s = await getSettings();
  return (s.adsScriptUrl || process.env.ADS_SCRIPT_URL || "").trim();
}

async function callScript(params, timeoutMs = 25000) {
  const base = await scriptUrl();
  if (!base) throw new Error("The branded ads link isn't set up yet (Settings → Branded ads).");
  const u = new URL(base);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(u, { redirect: "follow", signal: ctl.signal });
    const text = await r.text();
    let j;
    try { j = JSON.parse(text); } catch { throw new Error("The Google script didn't reply properly. Check it's deployed with access for “Anyone”."); }
    if (j.error) throw new Error(j.error);
    return j;
  } finally { clearTimeout(t); }
}

async function getFileBuffer(id) {
  const j = await callScript({ id }, 40000);
  return Buffer.from(j.data, "base64");
}

// Best guess from the file name alone, used until (or if) Claude reads the ad.
function guessFromName(name, folderPath) {
  const base = name.replace(/\.[a-z0-9]+$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  const parts = base.split(/\s+[-–|]\s+/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) return { client: parts[0], jobTitle: parts.slice(1).join(" – ") };
  const folder = (folderPath || []).slice(-1)[0];
  // Camera or export names (IMG_2231, Untitled design (4), 1080x1080…) say nothing useful.
  const meaningless = /^(img|dsc|pxl|photo|image|untitled|screenshot|copy of|final|v?\d)/i.test(base) || !/[a-z]{3}/i.test(base);
  if (folder) return { client: folder, jobTitle: meaningless ? "" : base };
  return { client: meaningless ? `Unlabelled ad (${base})` : base, jobTitle: "" };
}

async function labelWithClaude(file, buf) {
  const img = await sharp(buf).rotate().resize(1100, 1100, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 82 }).toBuffer();
  const reply = await askClaude({
    maxTokens: 2000,
    system: "You read recruitment job adverts and reply with JSON only.",
    content: [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: img.toString("base64") } },
      { type: "text", text: `This is a branded recruitment advert made by Elevation Recruitment for one of its clients. Which company is hiring, and for what job title?
The Elevation Recruitment name or logo is the agency, not the client — the client is the company the job is with. File name (may help, may be meaningless): "${file.name}". Folder: "${(file.path || []).join(" / ")}".
Reply with JSON only: {"client":"Company name","jobTitle":"Job title"}. Use null for anything you can't tell.` },
    ],
  });
  const j = parseJson(reply);
  return { client: j.client || null, jobTitle: j.jobTitle || null };
}

// List every ad with a label, sorted by client. Reads any new ads (within a time budget)
// and says how many are still waiting so the page can ask again.
export async function getOverrides() {
  if (!hasStore()) return {};
  return (await loadLatestJson(OVERRIDES).catch(() => null)) || {};
}

export async function saveOverrides(next) {
  const cur = await getOverrides();
  for (const [id, v] of Object.entries(next || {})) {
    if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) continue;
    const clean = { client: String(v.client || "").trim().slice(0, 120), jobTitle: String(v.jobTitle || "").trim().slice(0, 160), hidden: !!v.hidden };
    if (!clean.client && !clean.jobTitle && !clean.hidden) delete cur[id];
    else cur[id] = clean;
  }
  await saveJson(OVERRIDES, cur);
  return cur;
}

function shape(files, labels, overrides, includeHidden, warm = {}) {
  const key = (f) => `${f.id}:${f.updated}`;
  let ads = files.map((f) => {
    const g = guessFromName(f.name, f.path);
    const l = labels[key(f)] || {};
    const o = overrides[f.id] || {};
    const autoClient = (l.client || g.client || "Unknown client").trim();
    const autoJob = (l.jobTitle || g.jobTitle || "").trim();
    const client = o.client || autoClient;
    const jobTitle = o.client || o.jobTitle ? (o.jobTitle || "") : autoJob;
    return { id: f.id, updated: f.updated, name: f.name, client, jobTitle, label: jobTitle ? `${client} – ${jobTitle}` : client,
      thumb: warm[key(f)] ? fileUrl(thumbPath(f.id, f.updated)) : null,
      autoClient, autoJob, edited: !!(o.client || o.jobTitle), hidden: !!o.hidden };
  });
  if (!includeHidden) ads = ads.filter((a) => !a.hidden);
  ads.sort((a, b) => a.client.localeCompare(b.client, "en-GB", { sensitivity: "base" }) || a.jobTitle.localeCompare(b.jobTitle, "en-GB", { sensitivity: "base" }));
  return ads;
}

// The list as it was last read from Drive (no call to Google), so the picker opens straight away.
// Null if it has never been read.
export async function listAdsCached({ includeHidden = false } = {}) {
  if (!hasStore()) return null;
  const files = await loadLatestJson(FILES).catch(() => null);
  if (!files || !Array.isArray(files.files)) return null;
  const labels = (await loadLatestJson(LABELS).catch(() => null)) || {};
  const warm = (await loadLatestJson(WARM).catch(() => null)) || {};
  return { ads: shape(files.files, labels, await getOverrides(), includeHidden, warm), pending: 0, cached: true, at: files.at || null };
}

export async function listAds({ budgetMs = 90000, includeHidden = false } = {}) {
  const started = Date.now();
  const { files = [] } = await callScript({ list: "1" });
  const store = hasStore();
  if (store) {
    const prev = await loadLatestJson(FILES).catch(() => null);
    const sig = (fs) => JSON.stringify((fs || []).map((f) => [f.id, f.updated, f.name]));
    if (!prev || sig(prev.files) !== sig(files)) await saveJson(FILES, { at: new Date().toISOString(), files }).catch((e) => console.error(e));
  }
  const labels = (store && (await loadLatestJson(LABELS).catch(() => null))) || {};
  const warm = (store && (await loadLatestJson(WARM).catch(() => null))) || {};
  const key = (f) => `${f.id}:${f.updated}`;

  // New ads: read each one once, label it with Claude and keep a ready-to-use copy.
  // (Copies of older ads are made separately by warmAds, so this list comes back quickly.)
  const todo = files.filter((f) => hasClaude() && !labels[key(f)]);
  let changed = false, warmed = false;
  const queue = [...todo];
  async function worker() {
    while (queue.length && Date.now() - started < budgetMs) {
      const f = queue.shift();
      let buf = null;
      try { buf = await getFileBuffer(f.id); } catch (e) { console.error("ad download failed", f.name, e.message); }
      if (buf && store && !warm[key(f)]) {
        try { await saveCopies(f.id, f.updated, buf); warm[key(f)] = true; warmed = true; } catch (e) { console.error("ad copy failed", f.name, e.message); }
      }
      if (hasClaude() && !labels[key(f)]) {
        try {
          if (!buf) throw new Error("no file");
          labels[key(f)] = { ...(await labelWithClaude(f, buf)), by: "claude" };
        } catch (e) {
          console.error("label ad failed", f.name, e.message);
          labels[key(f)] = { client: null, jobTitle: null, by: "failed" };
        }
        changed = true;
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  if (changed && store) await saveJson(LABELS, labels).catch((e) => console.error(e));
  if (warmed && store) await saveJson(WARM, warm).catch((e) => console.error(e));

  const ads = shape(files, labels, await getOverrides(), includeHidden, warm);
  return { ads, pending: hasClaude() ? files.filter((f) => !labels[key(f)]).length : 0, cold: store ? files.filter((f) => !warm[key(f)]).length : 0 };
}

// Make the ready copy and preview of every ad that hasn't got one yet (run in the background by
// the picker and every night), so choosing and browsing ads is quick.
let warming = false;
export async function warmAds({ budgetMs = 240000 } = {}) {
  if (!hasStore() || warming) return { done: 0, left: null, busy: warming };
  warming = true;
  try {
    const started = Date.now();
    const list = await loadLatestJson(FILES).catch(() => null);
    const files = (list && list.files) || (await callScript({ list: "1" })).files || [];
    const warm = (await loadLatestJson(WARM).catch(() => null)) || {};
    const key = (f) => `${f.id}:${f.updated}`;
    const queue = files.filter((f) => !warm[key(f)]);
    let done = 0, sinceSave = 0;
    async function worker() {
      while (queue.length && Date.now() - started < budgetMs) {
        const f = queue.shift();
        try { await saveCopies(f.id, f.updated, await getFileBuffer(f.id)); warm[key(f)] = true; done++; sinceSave++; }
        catch (e) { console.error("ad copy failed", f.name, e.message); }
        if (sinceSave >= 10) { sinceSave = 0; await saveJson(WARM, warm).catch(() => {}); }
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker));
    if (done) await saveJson(WARM, warm).catch((e) => console.error(e));
    return { done, left: queue.length };
  } finally { warming = false; }
}

const stampOf = (updated) => String(updated || "").replace(/[^0-9]/g, "").slice(0, 14) || "0";
const fullPath = (id, updated) => `assets/branded-${id}-${stampOf(updated)}.jpg`;
const thumbPath = (id, updated) => `assets/adthumb-${id}-${stampOf(updated)}.jpg`;

// The ad at tile size (sharp when zoomed) and a small preview for the picker.
async function saveCopies(id, updated, buf) {
  // The tile is 365×456 on a 1920-wide page; 1600px on the long side keeps it crisp when zoomed.
  const img = sharp(buf).rotate().flatten({ background: "#ffffff" });
  const full = await img.clone().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
  const thumb = await img.clone().resize(320, 320, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer();
  await putFile(thumbPath(id, updated), thumb, "image/jpeg");
  return putFile(fullPath(id, updated), full, "image/jpeg");
}

// Copy one ad into the hub's storage at a size that stays sharp, and return its link.
export async function importAd(id, updated) {
  if (!/^[A-Za-z0-9_-]{10,}$/.test(String(id))) throw new Error("Bad ad id.");
  const path = fullPath(id, updated);
  const existing = await readFile(path).catch(() => null);
  if (existing) return fileUrl(path);
  await saveCopies(id, updated, await getFileBuffer(id));
  return fileUrl(path);
}

// Small preview for the picker and the Settings page, saved once per version of the file.
export async function adThumb(id, updated) {
  if (!/^[A-Za-z0-9_-]{10,}$/.test(String(id))) throw new Error("Bad ad id.");
  const path = thumbPath(id, updated);
  const existing = await readFile(path).catch(() => null);
  if (existing) return fileUrl(path);
  await saveCopies(id, updated, await getFileBuffer(id));
  return fileUrl(path);
}
