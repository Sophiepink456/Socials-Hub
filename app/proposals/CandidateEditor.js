"use client";

// The candidate pack form: fill in each section and the pack builds alongside.
// Same route as proposals: Save draft, send for proof-reading, then the back office checks it.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { packPages } from "../../lib/candidate/pages";
import {
  PACK_LIMITS as L, PACK_TEXT, PACK_WORDING, PACK_PHOTO_SLOTS, DEFAULT_ACCENT, DEFAULT_DARK,
  blankPack, normalisePack, morePhoto, emailFor, packTextFields, packFieldName, packPhotoFits, assignPackPhotos, packTeamSize, PACK_MAX_CONSULTANTS,
} from "../../lib/candidate/data";
import { STOCK_PHOTOS, PROPOSAL_CONSULTANTS as CONSULTANTS } from "../../lib/proposal/data";
import { CORE_PACK_PAGES } from "../../lib/candidate/extra";
import { setIn, getIn, readImage, limitHit, Count, Text, Check, Section, PhotoFramer, ScaledPage, LimitModal, StartFrom, LinesBox, PhotoSlotPicker, MarketingAccess, useMarketing, PageRequest, RequestedPages } from "./kit";
import { PageBuilder } from "./PageBuilder";

const DRAFT_KEY = "pack-draft-v1";
const ORD = ["", "First", "Second", "Third", "Fourth", "Fifth"];
const PATH = "/proposals/candidate-pack";

export default function CandidateEditor({ mode = "new", record = null, onRecord }) {
  const review = mode === "review";
  // Marketing team access (code entered at the top): every section, the full page builder and
  // straight-to-PDF downloads. Proof-readers in the review screen see everything too.
  const marketing = useMarketing();
  const full = review || marketing;
  const [p, setP] = useState(() => (record ? normalisePack(record.data) : blankPack()));
  const [page, setPage] = useState("title");
  const [open, setOpen] = useState(review ? "" : "start");
  const [busy, setBusy] = useState("");
  const [siteState, setSiteState] = useState({ busy: false, msg: "" });
  const [extrasState, setExtrasState] = useState({ busy: false, msg: "" });
  const [aboutState, setAboutState] = useState({ busy: false, msg: "", draft: "" });
  const [issues, setIssues] = useState(null);
  const [checkBusy, setCheckBusy] = useState(false);
  const [submit, setSubmit] = useState(null);
  const [done, setDone] = useState("");
  const [savedDraft, setSavedDraft] = useState(null);
  const [draft, setDraft] = useState(null);
  const [draftPanel, setDraftPanel] = useState(null);
  const [draftMsg, setDraftMsg] = useState("");
  const [sendTo, setSendTo] = useState(record ? (record.submittedBy && record.submittedBy.email) || "" : "");
  const loaded = useRef(false);
  const pRef = useRef(p);
  pRef.current = p;

  useEffect(() => {
    if (review) return;
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get("draft") && qs.get("k")) {
        fetch(`/api/proposals/draft?id=${encodeURIComponent(qs.get("draft"))}&k=${encodeURIComponent(qs.get("k"))}`, { cache: "no-store" })
          .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
          .then(({ ok, j }) => {
            if (!ok) { setDraftMsg(j.error || "That draft link isn't valid any more."); return; }
            loading.current = true; setP(normalisePack(j.data));
            setDraft({ id: j.id, k: j.k, link: window.location.href, savedBy: j.savedBy });
            setDraftMsg(j.copy ? `You’re editing the saved copy “${j.name}”. Save draft updates the saved copy; to make a new one from it, use “Start from” on a new form instead.` : j.submitted ? "This draft has already been sent for proof-reading. Any changes here would need sending again." : `Draft opened. Last saved ${new Date(j.updatedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.`);
          }).catch(() => setDraftMsg("Couldn't open that draft. Try the link again."));
        return;
      }
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (d && (d.clientName || d.roleTitle || d.about)) setSavedDraft(d);
    } catch {}
  }, []);
  useEffect(() => {
    if (!loaded.current) { loaded.current = JSON.stringify(p) !== JSON.stringify(blankPack()); if (!loaded.current) return; }
    if (review) return;
    const t = setTimeout(() => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(p)); } catch {} }, 400);
    return () => clearTimeout(t);
  }, [p]);

  const set = (path, value) => setP((cur) => setIn(cur, path, value));
  const pickPhoto = (key, url) => setP((cur) => ({ ...cur, [key]: url, photoPos: { ...(cur.photoPos || {}), [key]: undefined } }));
  const f = { p, set, setPage };
  const pages = useMemo(() => packPages(p), [p]);
  const current = pages.find((x) => x.key === page) || pages[0];

  // Pages with a text column that can fill up: every page is laid out off screen and measured.
  // If a change makes a column overflow, the change is undone and the "page is full" popup shows.
  const measureRef = useRef(null);
  const lastGood = useRef(p);
  const lastFit = useRef({});
  // A whole pack being opened (draft, proposal copy, start again) is taken as it is, even if a page
  // is already too full; only later edits that make it fuller are stopped.
  const loading = useRef(true);
  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root) return;
    // How far each column runs past its space (0 = fits).
    const now = {};
    root.querySelectorAll("[data-fit]").forEach((box) => {
      const inner = box.querySelector("[data-fit-inner]");
      const k = box.getAttribute("data-fit") + "|" + (box.closest("[data-page]") || {}).getAttribute?.("data-page");
      now[k] = inner ? Math.max(0, inner.offsetHeight - box.clientHeight) : 0;
    });
    // Only a change that makes a column run further over is undone. Anything else (colours,
    // pictures, other pages, or shortening text on a page that was already too full) goes through.
    const before = lastFit.current;
    const worse = Object.keys(now).find((k) => now[k] > 1 && now[k] > (before[k] ?? 0) + 1);
    if (worse && lastGood.current !== p && !loading.current) {
      setP(lastGood.current);
      window.dispatchEvent(new CustomEvent("proposal-limit", { detail: { full: true, label: worse.split("|")[0] } }));
      return;
    }
    loading.current = false;
    lastGood.current = p;
    lastFit.current = now;
  }, [p]);

  function pickConsultant(which, name) {
    setP((cur) => {
      const c = `c${which}`;
      const prev = cur[c] || {};
      let next = setIn(cur, `consultant${which}`, name);
      next = setIn(next, `${c}.name`, name);
      if (!prev.email || prev.email === emailFor(prev.name)) next = setIn(next, `${c}.email`, emailFor(name));
      return next;
    });
    setPage("contact");
  }

  // "Start from…": a proposal fills what matches; a pack or saved copy is copied in full.
  function startFrom(data, item) {
    loading.current = true;
    setPage("title");
    if (item.from === "candidate") {
      setP(normalisePack(data));
      return `Copied “${item.name || `${item.client} – ${item.role}`}” in full. Change the details for this role.`;
    }
    setP((cur) => normalisePack({ ...cur, ...data, coloursAuto: true }));
    // A proposal doesn't have the brand colours or homepage picture, so fetch those.
    if (data.clientWebsite) getExtras(data.clientWebsite, data.clientLogo);
    return "Copied the client, logo, About text, role details, salary, benefits, consultant and photos. Now add the parts only a candidate pack has.";
  }

  // Homepage picture for the laptop + brand colours.
  const [colourMsg, setColourMsg] = useState("");
  const [big, setBig] = useState(false);
  async function pickColoursAgain() {
    setColourMsg("Picking the brand colours…");
    try {
      const r = await fetch("/api/proposals/site-extras", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: p.clientWebsite, logo: p.clientLogo, coloursOnly: true }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (!j.colours) { setColourMsg("Couldn’t find brand colours on the logo or website. Choose them with the colour boxes."); return; }
      setP((cur) => ({ ...cur, accent: j.colours.accent, dark: j.colours.dark, coloursAuto: true }));
      setColourMsg(j.colours.source === "homepage" ? "Colours picked from the homepage picture." : "Colours picked from the website’s menus, backgrounds, buttons and logo.");
      setPage("about");
    } catch (e) { setColourMsg(e.message || "Couldn’t pick the colours. Try again in a moment."); }
  }

  async function getExtras(url, logo) {
    setExtrasState({ busy: true, msg: "Taking a picture of the homepage and picking the brand colours…" });
    try {
      const r = await fetch("/api/proposals/site-extras", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, logo }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setP((cur) => {
        let next = { ...cur };
        if (j.siteShot) next.siteShot = j.siteShot;
        if (j.colours && cur.coloursAuto !== false) next = { ...next, accent: j.colours.accent, dark: j.colours.dark, coloursAuto: true };
        return next;
      });
      const shotMsg = !url ? "" : j.siteShot ? "Homepage added to the About page laptop." : j.shotError || "Couldn't take a picture of the homepage.";
      const colMsg = j.colours ? (url ? "Brand colours picked." : "Brand colours picked from the logo.") : "Couldn't pick brand colours, so ours are used. Choose them below if needed.";
      setExtrasState({ busy: false, msg: `${shotMsg} ${colMsg}`.trim() });
    } catch (e) { setExtrasState({ busy: false, msg: e.message || "Couldn't read the homepage." }); }
  }

  async function findFromWebsite() {
    if (!p.clientWebsite.trim()) { setSiteState({ busy: false, msg: "Add the client's website address first." }); return; }
    const url = p.clientWebsite, company = p.clientName, hadLogo = !!p.clientLogo;
    setSiteState({ busy: true, msg: "Reading the website and picking photos… this takes up to a minute." });
    // Same as proposals: photos/logo and the About draft run together. The homepage picture and
    // colours wait until the photos are done, as three website readers at once can fail on the server.
    const about = draftAbout();
    const scrape = async () => {
      const res = await fetch("/api/proposals/scrape", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, company }) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || "Couldn't read that website.");
      return r;
    };
    let logo = "";
    try {
      let r;
      try { r = await scrape(); } catch { setSiteState({ busy: true, msg: "Trying the website again…" }); r = await scrape(); }
      const placed = assignPackPhotos(r.photos || []);
      logo = r.logo || "";
      setP((cur) => ({ ...cur, sitePhotos: r.photos || [], ...placed, ...(r.logo && !cur.clientLogo ? { clientLogo: r.logo } : {}) }));
      const n = (r.photos || []).length, k = Object.keys(placed).length;
      setSiteState({ busy: false, msg: `${n ? `Found ${n} usable photo${n === 1 ? "" : "s"} and placed ${k} of ${PACK_PHOTO_SLOTS.length}.` : "No usable photos on that site, so our own photos stay in."}${n && k < PACK_PHOTO_SLOTS.length ? " The other spots keep our photos, as the site didn't have pictures big enough to stay sharp there." : ""} ${r.logo ? `Logo found (${r.logoSource}).` : "No logo found. Please upload it below."} Swap any picture in that page’s section.` });
      setPage("title");
    } catch (e) { setSiteState({ busy: false, msg: e.message || "Couldn't read that website. Please try again." }); }
    const aboutOk = await about;
    // Colours are best taken from the logo, which may only just have been found.
    await getExtras(url, hadLogo ? p.clientLogo : logo || p.clientLogo).catch(() => {});
    if (!aboutOk) await draftAbout("Trying the About section again…");
  }

  async function draftAbout(startMsg) {
    if (!pRef.current.clientWebsite.trim()) { setAboutState({ busy: false, msg: "Add the client's website address first (section 2).", draft: "" }); return false; }
    setAboutState({ busy: true, msg: typeof startMsg === "string" ? startMsg : "Writing the About section from the client's website…", draft: "" });
    try {
      const res = await fetch("/api/proposals/about", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: pRef.current.clientWebsite, company: pRef.current.clientName }) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || "Couldn't write the About section. Please try again.");
      if (!r.about || !r.about.trim()) throw new Error("The draft came back empty. Please try again.");
      if (!(pRef.current.about || "").trim()) { set("about", r.about.slice(0, L.about)); setAboutState({ busy: false, msg: "Drafted from the client's website. Read it through and edit anything that isn't right.", draft: "" }); }
      else setAboutState({ busy: false, msg: "A new draft from the website is ready. Your current text has been kept.", draft: r.about.slice(0, L.about) });
      return true;
    } catch (e) { setAboutState({ busy: false, msg: e.message || "Couldn't write the About section. Please try again.", draft: "" }); return false; }
  }

  async function saveDraft(who) {
    setBusy("Saving draft…"); setDraftMsg("");
    try {
      const res = await fetch("/api/proposals/draft", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: draft && draft.id, key: draft && draft.k, proposal: p, name: who && who.name, email: who && who.email }) });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error);
      setDraft({ id: r.id, k: r.k, link: r.link, savedBy: (draft && draft.savedBy) || who });
      setDraftPanel(null);
      try { window.history.replaceState(null, "", `${PATH}?draft=${r.id}&k=${r.k}`); } catch {}
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      const t = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      setDraftMsg(r.emailed ? `Draft saved at ${t}. We've emailed you a link so you can carry on from any computer.` : `Draft saved at ${t}.`);
    } catch (e) { setDraftMsg(e.message || "Couldn't save the draft. Try again in a moment."); } finally { setBusy(""); }
  }

  function startAgain() {
    if (!confirm("Clear this candidate pack and start a new one?")) return;
    loading.current = true; setP(blankPack()); setPage("title"); setOpen("start"); setDraft(null); setDraftMsg(""); setIssues(null);
    try { window.history.replaceState(null, "", PATH); } catch {}
  }

  async function runCheck() {
    setCheckBusy(true);
    try {
      const res = await fetch("/api/proposals/proofread", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: packTextFields(p) }) });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error);
      setIssues(r.issues || []);
      return r.issues || [];
    } catch (e) { alert(e.message || "The check didn't work this time."); return null; } finally { setCheckBusy(false); }
  }
  function applyFix(i) {
    const it = issues[i];
    set(it.field, String(getIn(p, it.field) || "").replace(it.find, it.replace));
    setIssues(issues.filter((_, j) => j !== i));
  }

  async function sendForProofing() {
    if (!submit.email.trim()) { alert("Add your email so the finished pack can come back to you."); return; }
    setBusy("Sending…");
    try {
      const res = await fetch("/api/proposals/submit", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposal: p, submitter: submit, draft: draft ? { id: draft.id, k: draft.k } : null }) });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error);
      setSubmit(null);
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      setDone("Sent for proof-reading. You'll get the finished PDF by email once it's been checked.");
    } catch (e) { alert(e.message || "Sorry, it didn't send. Try again in a moment."); } finally { setBusy(""); }
  }

  async function reviewAction(action, label) {
    if (action === "send-consultant" && !sendTo.trim()) { alert("Add the consultant's email."); return; }
    setBusy(label);
    try {
      const res = await fetch(`/api/proposals/${record.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: record.key, action, data: p, to: sendTo }) });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error);
      onRecord && onRecord(r);
      setDone(action === "save" ? "Changes saved and the PDF updated." : action === "send-check" ? "Sent to the final checker." : `Sent to ${sendTo}.`);
    } catch (e) { alert(e.message || "Something went wrong."); } finally { setBusy(""); }
  }

  async function downloadPdf() {
    setBusy("Building PDF…");
    try {
      const res = await fetch("/api/proposals/pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ proposal: p }) });
      if (!res.ok) throw new Error(await res.text());
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url; a.download = `Candidate Pack - ${(p.clientName || "Client").trim()} - ${(p.roleTitle || "Role").trim()}.pdf`.replace(/[\\/:*?"<>|]+/g, "");
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch { alert("Sorry, the PDF didn't build. Try again in a moment."); } finally { setBusy(""); }
  }

  const team = packTeamSize(p);
  const slot = (k) => PACK_PHOTO_SLOTS.find((s) => s.key === k);
  const pic = (k, label) => <PhotoSlotPicker p={p} setP={setP} slot={slot(k)} page={slot(k).page} setPage={setPage} stock={STOCK_PHOTOS} fits={packPhotoFits} label={label} />;
  // Picture for an extra Key / Looking page, stored on that page (keyMore[j].photo). The picker
  // works on top-level fields, so it's given a stand-in field and the result is moved into place.
  const morePic = (kind, j) => {
    const path = kind === "key" ? "keyMore" : "lookingMore";
    const posKey = `${path}.${j}.photo`;
    const TMP = "__morePhoto";
    const base = slot(kind === "key" ? "photoKey" : "photoLooking");
    const view = { ...p, [TMP]: morePhoto(p, kind, j, STOCK_PHOTOS) };
    const setView = (fn) => setP((cur) => {
      const next = fn({ ...cur, [TMP]: morePhoto(cur, kind, j, STOCK_PHOTOS) });
      const { [TMP]: photo, ...rest } = next;
      const photoPos = { ...(rest.photoPos || {}) };
      delete photoPos[TMP];
      photoPos[posKey] = undefined;
      return { ...rest, photoPos, [path]: (cur[path] || []).map((x, i) => (i === j ? { ...x, photo } : x)) };
    });
    return <PhotoSlotPicker p={view} setP={setView} slot={{ ...base, key: TMP, label: `${base.label}, page ${j + 2}` }} page={`${kind}-${j + 2}`} setPage={setPage} stock={STOCK_PHOTOS} fits={packPhotoFits} label="Picture for this page" />;
  };
  // Extra pages in the Key Responsibilities / Looking For format.
  const moreList = (kind, label) => {
    const path = kind === "key" ? "keyMore" : "lookingMore";
    const list = p[path] || [];
    return (
      <>
        {list.map((m, j) => (
          <div key={j} className="subgroup">
            <h3 className="group-title" style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{label} – page {j + 2}</span>
              <button type="button" className="link muted" onClick={() => { if (confirm(`Remove ${label} page ${j + 2}?`)) { setP((cur) => ({ ...cur, [path]: (cur[path] || []).filter((_, i) => i !== j) })); setPage(kind); } }}>Remove page</button>
            </h3>
            <LinesBox label="Points on this page" path={`${path}.${j}.points`} max={L.points} each={L.point} placeholder="Point" page={`${kind}-${j + 2}`} subheads {...f} />
            {morePic(kind, j)}
          </div>
        ))}
        {list.length < 4 ? (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => { setP((cur) => ({ ...cur, [path]: [...(cur[path] || []), { points: [""] }] })); setPage(`${kind}-${list.length + 2}`); }}>
            + Add another {label} page
          </button>
        ) : <div className="hint">Up to 5 pages.</div>}
        <div className="hint">Use another page when the points don’t all fit on one. It has the same heading with “Continued.” and its own picture.</div>
      </>
    );
  };
  const SECTION_PAGE = { start: "title", client: "title", consultants: "contact", about: "about", role: "role", key: "key", looking: "looking", offer: "offer", opportunity: "opportunity", pictures: "next", wording: "next", pages: "title", builder: "title" };
  const toggle = (k) => { if (open !== k && SECTION_PAGE[k]) setPage(SECTION_PAGE[k]); setOpen((o) => (o === k ? "" : k)); };
  const setColour = (k, v) => setP((cur) => ({ ...cur, [k]: v, coloursAuto: false }));

  return (
    <div className="peditor">
      <LimitModal />
      <div className="pform">
        {!review ? <MarketingAccess onDownload={downloadPdf} busy={busy === "Building PDF…" ? busy : ""} /> : null}
        {savedDraft && !review ? (
          <div className="done-msg" style={{ marginBottom: 14 }}>
            You have an unfinished candidate pack{savedDraft.clientName ? ` for ${savedDraft.clientName}` : ""}{savedDraft.roleTitle ? ` (${savedDraft.roleTitle})` : ""}.{" "}
            <button type="button" className="link" onClick={() => { loading.current = true; setP(normalisePack(savedDraft)); setSavedDraft(null); }}>Carry on with it</button>
            {" or "}
            <button type="button" className="link" onClick={() => { try { localStorage.removeItem(DRAFT_KEY); } catch {} setSavedDraft(null); }}>start fresh</button>.
          </div>
        ) : null}

        {!review ? (
          <Section title="1. Start from one already made (optional)" open={open === "start"} onToggle={() => toggle("start")} done>
            <p className="hint" style={{ marginTop: 0 }}>Start from a candidate pack or saved copy (copies everything), or from a proposal for the same client and role (copies the client, logo, About text, role details, salary, benefits, consultant and photos).</p>
            <StartFrom target="candidate" onPick={startFrom} />
          </Section>
        ) : null}

        <Section title={`${review ? 1 : 2}. Client & role`} open={open === "client"} onToggle={() => toggle("client")} done={!!(p.clientName && p.roleTitle)}>
          <Text label="Client name" path="clientName" max={L.clientName} page="about" placeholder="e.g. Mail Metrics" {...f} />
          <Text label="Role title" path="roleTitle" max={L.roleTitle} page="title" placeholder="e.g. Manufacturing Manager" {...f} hint="The big heading on the title page." />
          <Text label="Client website" path="clientWebsite" type="url" page="title" placeholder="e.g. www.mailmetrics.com" {...f} />
          <div className="row">
            <button type="button" className="btn btn-ghost btn-small" onClick={findFromWebsite} disabled={siteState.busy}>
              {siteState.busy ? "Looking…" : "Get photos, logo, colours & About text from the website"}
            </button>
            {siteState.msg ? (
              <div className="hint">{siteState.msg}{!siteState.busy && /photo/i.test(siteState.msg) ? <div style={{ marginTop: 6 }}><strong>Note: Marketing will finalise all imagery and upload more images should there not be enough from the client’s website.</strong></div> : null}</div>
            ) : <div className="hint">Pulls the client’s logo and photos, takes a picture of their homepage for the About page, picks their brand colours and drafts the About section.</div>}
            {extrasState.msg ? <div className="hint">{extrasState.msg}</div> : null}
            {aboutState.msg && open === "client" ? <div className="hint"><strong>About section:</strong> {aboutState.msg}</div> : null}
          </div>
          <div className="row">
            <label className="label"><span>Client logo <span className="opt">(found automatically, or upload a PNG/SVG)</span></span></label>
            <input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" onChange={async (e) => {
              const file = e.target.files && e.target.files[0];
              if (!file) return;
              set("clientLogo", await readImage(file, 1200, "image/png")); setPage("title");
            }} />
            {p.clientLogo ? (
              <div className="logo-row" style={{ background: "#333" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.clientLogo} alt="Client logo" />
                <button type="button" className="link" style={{ color: "#fff" }} onClick={() => set("clientLogo", "")}>Remove</button>
              </div>
            ) : null}
          </div>
          {p.clientLogo ? (
            <div className="row">
              <label className="label" htmlFor="logoSize"><span>Logo size <span className="opt">({Number(p.logoSize) || 100}%)</span></span></label>
              <input id="logoSize" type="range" min={60} max={250} step={5} value={Number(p.logoSize) || 100} style={{ width: "100%" }} onChange={(e) => { set("logoSize", Number(e.target.value)); setPage("title"); }} />
            </div>
          ) : null}
          <Check label="Show the logo in white" path="logoWhite" page="title" {...f}
            hint="The logo appears in its own colours. Tick this if it has dark lettering that won’t show up on the dark background." />
          <div className="row">
            <label className="label"><span>Brand colours</span></label>
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
              <label className="check" style={{ gap: 8 }}>
                <ColourBox value={p.accent || DEFAULT_ACCENT} onPick={(v) => { setColour("accent", v); setPage("role"); }} />
                Accent, a light colour <span className="opt">(About panel, client name, full stops, icons, lines)</span>
              </label>
              <label className="check" style={{ gap: 8 }}>
                <ColourBox value={p.dark || DEFAULT_DARK} onPick={(v) => { setColour("dark", v); setPage("about"); }} />
                Dark <span className="opt">(End page background)</span>
              </label>
            </div>
            <div className="hint">
              {p.coloursAuto ? "Picked automatically from the client’s logo or website. " : ""}
              <button type="button" className="link" disabled={colourMsg === "Picking the brand colours…" || !(p.clientWebsite || p.clientLogo)} onClick={pickColoursAgain}>Pick from the website again</button>
              {" · "}
              <button type="button" className="link" onClick={() => setP((c) => ({ ...c, accent: DEFAULT_ACCENT, dark: DEFAULT_DARK, coloursAuto: false }))}>Use Elevation colours</button>
              {colourMsg ? <div style={{ marginTop: 4 }}>{colourMsg}</div> : null}
              {p.accent && p.accent.toLowerCase() !== DEFAULT_ACCENT && lightness(p.accent) < 0.6 ? <div style={{ marginTop: 4, color: "#b45309" }}>The accent should be a light colour, like the light blue on the Bioscapes pack. Pick a lighter shade in the accent box.</div> : null}
            </div>
          </div>
          {pic("photoTitle", "Title page picture")}
        </Section>

        <Section title={`${review ? 2 : 3}. Consultant(s)`} open={open === "consultants"} onToggle={() => toggle("consultants")} done={!!p.consultant1}>
          <div className="row">
            <label className="label" htmlFor="pc1"><span>Consultant</span></label>
            <select id="pc1" className="select" value={p.consultant1} onChange={(e) => pickConsultant(1, e.target.value)}>
              <option value="">Select a consultant</option>
              {withCurrent(CONSULTANTS, p.consultant1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="row">
            <label className="label" htmlFor="pcn"><span>How many consultants on this pack?</span></label>
            <select id="pcn" className="select" value={team} onChange={(e) => { const n = Number(e.target.value); setP((cur) => ({ ...cur, consultantCount: n, twoConsultants: n === 2 })); setPage("contact"); }}>
              {Array.from({ length: PACK_MAX_CONSULTANTS }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
            </select>
            {team > 1 ? <div className="hint">With more than one consultant, the Contact page lists everyone together.</div> : null}
          </div>
          {Array.from({ length: team - 1 }, (_, i) => i + 2).map((n) => (
            <div key={n} className="row">
              <label className="label" htmlFor={`pc${n}`}><span>{ORD[n]} consultant</span></label>
              <select id={`pc${n}`} className="select" value={p[`consultant${n}`] || ""} onChange={(e) => pickConsultant(n, e.target.value)}>
                <option value="">Select a consultant</option>
                {withCurrent(CONSULTANTS, p[`consultant${n}`]).filter((c) => !Array.from({ length: team }, (_, j) => p[`consultant${j + 1}`]).some((x, j) => x === c && j + 1 !== n)).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          ))}
          {Array.from({ length: team }, (_, i) => i + 1).map((n) => (
            <div key={n} className="subgroup">
              <h3 className="group-title">{p[`consultant${n}`] || (n === 1 ? "Consultant" : `${ORD[n]} consultant`)}</h3>
              <Text label="Job title" path={`c${n}.title`} max={L.consultantTitle} page="contact" placeholder="e.g. Associate Director" {...f} />
              <Text label="Phone" path={`c${n}.phone`} max={L.phone} page="contact" placeholder="e.g. 07740 406 126" {...f} />
              <Text label="Email" path={`c${n}.email`} max={L.email} page="contact" {...f} />
            </div>
          ))}
          <div className="hint">Headshots are added automatically.</div>
        </Section>

        <Section title={`${review ? 3 : 4}. About ${p.clientName || "the client"}`} open={open === "about"} onToggle={() => toggle("about")} done={!!p.about}>
          <Text label="About the client" path="about" max={L.about} multiline rows={12} page="about" {...f} hint="Start a new line for a new paragraph. Start a line with “- ” for a bullet point or “## ” for a bold subheading, and put **stars** round words to make them bold." />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: -6 }}>
            <button type="button" className="btn btn-ghost btn-small" onClick={draftAbout} disabled={aboutState.busy}>{aboutState.busy ? "Writing…" : p.about ? "Redraft from the website" : "Draft from the website"}</button>
            {aboutState.draft ? <button type="button" className="btn btn-primary btn-small" onClick={() => { set("about", aboutState.draft); setAboutState({ busy: false, msg: "Replaced with the website draft. Edit as needed.", draft: "" }); setPage("about"); }}>Use the new draft</button> : null}
          </div>
          {aboutState.msg ? <div className="hint">{aboutState.msg}</div> : null}
          {aboutState.draft ? <div className="hint" style={{ whiteSpace: "pre-line", background: "#f6f6f6", padding: 10, borderRadius: 8 }}>{aboutState.draft}</div> : null}
          <div className="row" style={{ marginTop: 14 }}>
            <label className="label"><span>Homepage on the laptop</span></label>
            {p.siteShot ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.siteShot} alt="" style={{ width: 240, borderRadius: 6, border: "1px solid #ddd", display: "block" }} />
            ) : <div className="hint">Added automatically when you use the website button.</div>}
            <div className="actions" style={{ marginTop: 6 }}>
              <label className="btn btn-ghost btn-small" style={{ cursor: "pointer" }}>Upload a screenshot instead
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={async (e) => { const file = e.target.files && e.target.files[0]; if (file) { set("siteShot", await readImage(file, 1800)); setPage("about"); } e.target.value = ""; }} />
              </label>
              {p.clientWebsite ? <button type="button" className="link" disabled={extrasState.busy} onClick={() => getExtras(p.clientWebsite, "")}>{extrasState.busy ? "Taking it…" : "Take it again"}</button> : null}
            </div>
          </div>
        </Section>

        <Section title={`${review ? 4 : 5}. The Opportunity`} open={open === "opportunity"} onToggle={() => toggle("opportunity")} done={!!p.opportunity}>
          <Text label="The opportunity" path="opportunity" max={L.opportunity} multiline rows={10} page="opportunity" {...f}
            hint="Why the role exists and why it’s a good move. Start a new line for a new paragraph; “- ” for a bullet point, “## ” for a bold subheading, **stars** for bold." />
          {pic("photoOpportunity", "The Opportunity picture")}
        </Section>

        <Section title={`${review ? 5 : 6}. The Role`} open={open === "role"} onToggle={() => toggle("role")} done={!!(p.jobTitle && p.roleProfile)}>
          <Text label="Job title" path="jobTitle" max={L.jobTitle} page="role" {...f} />
          <Text label="Location" path="location" max={L.location} page="role" placeholder="e.g. Huddersfield or Leicester" {...f} />
          <Text label="Reporting to" path="reportingTo" max={L.reportingTo} page="role" {...f} />
          {!p.noDirectReports ? <Text label="Direct reports" path="directReports" max={L.directReports} page="role" {...f} /> : null}
          <Check label="No direct reports (remove this line)" path="noDirectReports" page="role" {...f} />
          <Text label="Role profile" path="roleProfile" max={L.roleProfile} multiline rows={10} page="role" {...f} hint="Start a new line for a new paragraph. Start a line with “- ” for a bullet point or “## ” for a bold subheading, and put **stars** round words to make them bold." />
          {pic("photoRole", "The Role picture")}
        </Section>

        <Section title={`${review ? 6 : 7}. Key Responsibilities`} open={open === "key"} onToggle={() => toggle("key")} done={(p.keyPoints || []).some((x) => String(x).trim())}>
          <Text label="Intro paragraph" path="keyText" max={L.keyText} multiline rows={4} page="key" optional {...f} hint="Shown above the bullet points. The page stops taking more text once it’s full." />
          <LinesBox label="Responsibilities" path="keyPoints" max={L.points} each={L.point} placeholder="Responsibility" page="key" subheads {...f} />
          {moreList("key", "Key Responsibilities")}
          {pic("photoKey", "Key Responsibilities picture")}
        </Section>

        <Section title={`${review ? 7 : 8}. What We’re Looking For`} open={open === "looking"} onToggle={() => toggle("looking")} done={(p.lookingPoints || []).some((x) => String(x).trim())}>
          <Text label="Intro paragraph" path="lookingText" max={L.lookingText} multiline rows={4} page="looking" optional {...f} hint="Shown above the bullet points. The page stops taking more text once it’s full." />
          <LinesBox label="Skills and attributes" path="lookingPoints" max={L.points} each={L.point} placeholder="Point" page="looking" subheads {...f} />
          <Text label="Closing line under the points" path="lookingOutro" max={L.lookingOutro} multiline rows={3} page="looking" optional {...f}
            placeholder="e.g. Experience within food manufacturing would be particularly beneficial." />
          {moreList("looking", "What We’re Looking For")}
          {pic("photoLooking", "What We’re Looking For picture")}
        </Section>

        <Section title={`${review ? 8 : 9}. What’s on Offer`} open={open === "offer"} onToggle={() => toggle("offer")} done={!!(p.salary && p.why)}>
          <Text label="Salary" path="salary" max={L.salary} page="offer" placeholder="e.g. £80,000 - £90,000" {...f} />
          <Text label="Contract" path="contract" max={L.contract} multiline rows={2} page="offer" placeholder="e.g. Permanent afternoon shift: Monday–Thursday, 2pm–Midnight" {...f} hint="Longer lines wrap underneath on the page." />
          <LinesBox label="Benefits" path="benefits" max={L.benefits} each={L.benefit} placeholder="Benefit" page="offer" {...f} />
          <Text label="Why this role stands out" path="why" max={L.why} multiline rows={7} page="offer" {...f} hint="Start a new line for a new paragraph. Start a line with “- ” for a bullet point or “## ” for a bold subheading, and put **stars** round words to make them bold." />
          {pic("photoOffer", "What’s on Offer picture")}
        </Section>

        <Section title={`${review ? 9 : 10}. Next Steps & End pictures`} open={open === "pictures"} onToggle={() => toggle("pictures")} done>
          <p className="hint" style={{ marginTop: 0 }}>The other pages’ pictures are chosen in their own sections above.</p>
          {pic("photoNext", "Next Steps picture (bottom strip)")}
          {pic("photoEnd", "End page picture (faint circle)")}
        </Section>

        <Section title={`${review ? 10 : 11}. Add more pages${full && (p.extraPages || []).length ? ` (${(p.extraPages || []).length} added)` : !full && ((p.pageRequest || {}).files || []).length ? ` (${p.pageRequest.files.length} document${p.pageRequest.files.length === 1 ? "" : "s"})` : ""}`} open={open === "builder"} onToggle={() => toggle("builder")} done>
          {full ? <><RequestedPages p={p} /><PageBuilder kind="pack" p={p} setP={setP} setPage={setPage} pages={pages} /></> : <PageRequest p={p} setP={setP} />}
        </Section>

        {full ? (
          <Section title={`Edit page wording${Object.keys(p.pageText || {}).length ? ` (${Object.keys(p.pageText).length} changed)` : ""} (marketing team)`} open={open === "wording"} onToggle={() => toggle("wording")} done>
            <PackWording p={p} setP={setP} setPage={setPage} />
          </Section>
        ) : null}

        {issues ? (
          <div className="issues">
            <div className="issues-head">{issues.length ? `${issues.length} thing${issues.length === 1 ? "" : "s"} to check` : "No spelling or grammar mistakes found."}</div>
            {issues.map((it, i) => (
              <div key={i} className="issue">
                <div className="issue-field">{packFieldName(it.field)}</div>
                <div><s>{it.find}</s> → <b>{it.replace}</b></div>
                {it.why ? <div className="hint" style={{ marginTop: 2 }}>{it.why}</div> : null}
                <div className="issue-actions">
                  <button type="button" className="link" onClick={() => applyFix(i)}>Fix it</button>
                  <button type="button" className="link muted" onClick={() => setIssues(issues.filter((_, j) => j !== i))}>Ignore</button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {done ? <div className="done-msg">{done}</div> : null}

        {submit && !review ? (
          <div className="psec open send-panel">
            <div className="psec-body" style={{ borderTop: 0 }}>
              <h3 className="group-title" style={{ marginTop: 0 }}>Send for proof-reading</h3>
              <div className="row"><label className="label"><span>Your name</span></label><input className="input" value={submit.name} onChange={(e) => setSubmit({ ...submit, name: e.target.value })} /></div>
              <div className="row"><label className="label"><span>Your email (the finished PDF comes back here)</span></label><input className="input" type="email" value={submit.email} onChange={(e) => setSubmit({ ...submit, email: e.target.value })} /></div>
              {issues && issues.length ? <div className="hint warn">There are still {issues.length} spelling or grammar point{issues.length === 1 ? "" : "s"} above. You can fix them first or send anyway.</div> : null}
              <div className="actions">
                <button type="button" className="btn btn-primary" onClick={sendForProofing} disabled={!!busy}>{busy || "Send"}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setSubmit(null)}>Cancel</button>
              </div>
            </div>
          </div>
        ) : null}

        {review ? (
          <>
            <div className="actions">
              <button type="button" className="btn btn-ghost" onClick={runCheck} disabled={checkBusy}>{checkBusy ? "Checking…" : "Check spelling & grammar"}</button>
              <button type="button" className="btn btn-ghost" onClick={() => reviewAction("save", "Saving…")} disabled={!!busy}>Save changes</button>
            </div>
            <div className="actions"><button type="button" className="btn btn-primary" onClick={() => reviewAction("send-check", "Sending…")} disabled={!!busy}>{busy || "Send to final checker"}</button></div>
            <div className="row" style={{ marginTop: 10 }}>
              <label className="label"><span>Consultant’s email</span></label>
              <input className="input" type="email" value={sendTo} onChange={(e) => setSendTo(e.target.value)} />
            </div>
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={() => { if (confirm(`Send the finished candidate pack to ${sendTo}?`)) reviewAction("send-consultant", "Sending…"); }} disabled={!!busy}>Send to consultant</button>
              <button type="button" className="btn btn-ghost" onClick={downloadPdf} disabled={!!busy}>Download PDF</button>
            </div>
          </>
        ) : (
          <>
            <div className="actions">
              <button type="button" className="btn btn-ghost" onClick={runCheck} disabled={checkBusy}>{checkBusy ? "Checking…" : "Check spelling & grammar"}</button>
              <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => { if (draft) saveDraft(null); else setDraftPanel({ name: p.consultant1 || "", email: p.c1.email || emailFor(p.consultant1) || "" }); }}>
                {busy === "Saving draft…" ? busy : "Save draft"}
              </button>
            </div>
            {draftPanel ? (
              <div className="psec open send-panel">
                <div className="psec-body" style={{ borderTop: 0 }}>
                  <h3 className="group-title" style={{ marginTop: 0 }}>Save draft</h3>
                  <p className="hint" style={{ marginTop: 0 }}>We’ll email you a link so you can carry on from any computer.</p>
                  <div className="row"><label className="label"><span>Your name</span></label><input className="input" value={draftPanel.name} onChange={(e) => setDraftPanel({ ...draftPanel, name: e.target.value })} /></div>
                  <div className="row"><label className="label"><span>Your email</span></label><input className="input" type="email" value={draftPanel.email} onChange={(e) => setDraftPanel({ ...draftPanel, email: e.target.value })} /></div>
                  <div className="actions">
                    <button type="button" className="btn btn-primary" onClick={() => saveDraft(draftPanel)} disabled={!!busy || !draftPanel.email.trim()}>{busy === "Saving draft…" ? busy : "Save draft"}</button>
                    <button type="button" className="btn btn-ghost" onClick={() => setDraftPanel(null)}>Cancel</button>
                  </div>
                </div>
              </div>
            ) : null}
            {draftMsg ? (
              <div className="done-msg">
                {draftMsg}
                {draft && draft.link ? <> <button type="button" className="link" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(draft.link); setDraftMsg("Link copied. Paste it anywhere to come back to this draft."); }}>Copy the link</button></> : null}
              </div>
            ) : null}
            <div className="actions">
              <button type="button" className="btn btn-primary" disabled={!!busy || checkBusy} onClick={async () => {
                setDone("");
                const found = issues === null ? await runCheck() : issues;
                if (found === null && !confirm("The spelling check didn't run. Send anyway?")) return;
                setSubmit({ name: p.consultant1 || "", email: p.c1.email || emailFor(p.consultant1) || "" });
              }}>Send for proof-reading</button>
              <button type="button" className="btn btn-ghost" onClick={startAgain}>Start a new pack</button>
            </div>
            <p className="hint">{draft ? "Press Save draft to update your saved copy." : "Your work is kept in this browser as you go. Save draft keeps a copy you can open from any computer."}</p>
          </>
        )}
      </div>

      <div className="ppreview">
        <div className="ptabs">
          {pages.map((pg, i) => (
            <button key={pg.key} type="button" className={"tab" + (pg.key === current.key ? " on" : "")} onClick={() => setPage(pg.key)}>{i + 1}. {pg.label}</button>
          ))}
        </div>
        <ScaledPage>{current.el}</ScaledPage>
        <div aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, overflow: "hidden", visibility: "hidden", pointerEvents: "none" }}>
          <div ref={measureRef} style={{ width: 1920 }}>{pages.map((pg) => <div key={pg.key} data-page={pg.key}>{pg.el}</div>)}</div>
        </div>
        <div className="preview-note">Page {pages.indexOf(current) + 1} of {pages.length} · 1920 × 1080 · <button type="button" className="link" onClick={() => setBig(true)}>View full size</button></div>
        {big ? <FullSize onClose={() => setBig(false)}>{current.el}</FullSize> : null}
      </div>
    </div>
  );
}

// The page at (nearly) its real size. Small previews make thin text look heavier on some
// screens, so this is the way to check the typography against the design.
function FullSize({ onClose, children }) {
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div role="dialog" aria-label="Full size page" onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,.82)", overflow: "auto", padding: 20, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ width: "min(1920px, 100%)", flex: "none" }} onClick={(e) => e.stopPropagation()}>
        <ScaledPage>{children}</ScaledPage>
      </div>
      <button type="button" className="btn btn-ghost" style={{ marginTop: 14, background: "#fff" }} onClick={onClose}>Close</button>
    </div>
  );
}

// Back office: change the standard wording on any page of this pack. Blank = standard.
function PackWording({ p, setP, setPage }) {
  const [openKey, setOpenKey] = useState("");
  const tx = p.pageText || {};
  function setField(k, v) {
    setP((cur) => {
      const next = { ...(cur.pageText || {}) };
      if (!String(v).trim() || v === PACK_TEXT[k]) delete next[k]; else next[k] = v;
      return { ...cur, pageText: next };
    });
  }
  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>Each box starts with the standard wording. Change it for this pack only; clear a box to go back to the standard. In headings, put * around the words shown in the client’s colour, e.g. Key *Responsibilities*. Press <b>Save changes</b> to keep it.</p>
      {PACK_WORDING.filter((w) => w.fields.length).map((w) => {
        const changed = w.fields.filter(([k]) => tx[k] != null).length;
        const isOpen = openKey === w.page;
        return (
          <div key={w.page} className="panel" style={{ padding: 14, marginTop: 10 }}>
            <div className="row" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 0 }}>
              <button type="button" className="link" style={{ fontWeight: 700, textAlign: "left" }} onClick={() => { setOpenKey(isOpen ? "" : w.page); setPage(w.page); }}>
                {isOpen ? "–" : "+"} {w.label}{changed ? ` · ${changed} change${changed === 1 ? "" : "s"}` : ""}
              </button>
              {changed ? <button type="button" className="link muted" onClick={() => setP((cur) => { const next = { ...(cur.pageText || {}) }; w.fields.forEach(([k]) => delete next[k]); return { ...cur, pageText: next }; })}>Reset page</button> : null}
            </div>
            {isOpen ? (
              <div style={{ marginTop: 12 }}>
                {w.fields.map(([k, label, max, area]) => {
                  const val = tx[k] != null ? tx[k] : PACK_TEXT[k];
                  const onChange = (v) => { if (v.length > max) { limitHit(label, max, v.length); v = v.slice(0, max); } setField(k, v); };
                  return (
                    <div key={k} className="row">
                      <label className="label" htmlFor={`pw-${k}`}><span>{label}{tx[k] != null ? " · changed" : ""}</span><Count value={val} max={max} /></label>
                      {area ? <textarea id={`pw-${k}`} className="input" rows={3} value={val} spellCheck lang="en-GB" onFocus={() => setPage(w.page)} onChange={(e) => onChange(e.target.value)} />
                        : <input id={`pw-${k}`} className="input" value={val} spellCheck lang="en-GB" onFocus={() => setPage(w.page)} onChange={(e) => onChange(e.target.value)} />}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
}

// Back office: take standard pages out of this pack. (Added pages are in "Add more pages".)
function PackPagesEditor({ p, setP, setPage }) {
  const hidden = new Set(p.hiddenPages || []);
  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>Untick a page to leave it out of this pack. Tick it again to put it back.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "4px 16px" }}>
        {CORE_PACK_PAGES.map(([k, label]) => (
          <label key={k} className="check" style={{ opacity: hidden.has(k) ? 0.55 : 1 }}>
            <input type="checkbox" checked={!hidden.has(k)} disabled={k === "title"} onChange={(ev) => {
              const keep = ev.target.checked;
              setP((cur) => { const h = new Set(cur.hiddenPages || []); if (keep) h.delete(k); else h.add(k); return { ...cur, hiddenPages: [...h] }; });
              if (keep) setPage(k);
            }} />
            {label}{hidden.has(k) ? " (removed)" : ""}
          </label>
        ))}
      </div>
    </>
  );
}

// A colour box. Dragging round the colour picker updates the pack a moment after you stop,
// so the preview keeps up instead of redrawing every page on every tiny move.
function ColourBox({ value, onPick }) {
  const [v, setV] = useState(value);
  const t = useRef(null);
  useEffect(() => { setV(value); }, [value]);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <input type="color" value={v} style={{ width: 44, height: 32, padding: 0, border: 0, background: "none", cursor: "pointer" }}
      onChange={(e) => { const nv = e.target.value; setV(nv); clearTimeout(t.current); t.current = setTimeout(() => onPick(nv), 150); }} />
  );
}

const withCurrent = (list, cur) => (cur && !list.includes(cur) ? [...list, cur] : list);

// 0 (black) to 1 (white): HSL lightness of a #rrggbb colour.
function lightness(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return 1;
  const v = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  return (Math.max(...v) + Math.min(...v)) / 2;
}
