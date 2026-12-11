"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { proposalPages } from "../../lib/proposal/pages";
import { EXTRA_STYLES, styleById, defaultsFor, wordingFields } from "../../lib/proposal/extra";
import {
  APPROACH, PROPOSAL_CONSULTANTS, LIMITS, teamSize, PHOTO_SLOTS, STOCK_PHOTOS, blankProposal, emailFor, normalise, PAYMENT_TERMS, PAYMENT_NOTE,
  assignPhotos, photoFits, textFields, fieldName, SECTIONS,
  MAX_ROLES, roleProfileLimit, blankRole,
} from "../../lib/proposal/data";

import { setIn, getIn, readImage, limitHit, Count, Text, Check, Section, PhotoFramer, ScaledPage, StartFrom, LinesBox, PhotoSlotPicker, MarketingAccess, useMarketing, PageRequest, RequestedPages } from "./kit";
import { PageBuilder } from "./PageBuilder";

const DRAFT_KEY = "proposal-draft-v1";

// ---- the editor --------------------------------------------------------------

export default function ProposalEditor({ mode = "new", record = null, onRecord }) {
  const review = mode === "review";
  // Marketing team access (code entered at the top): every section, the full page builder and
  // straight-to-PDF downloads. Proof-readers in the review screen see everything too.
  const marketing = useMarketing();
  const full = review || marketing;
  const [p, setP] = useState(() => (record ? normalise(record.data) : blankProposal()));
  const [page, setPage] = useState("title");
  const [open, setOpen] = useState(review ? "" : "client");
  const [busy, setBusy] = useState("");
  const [siteState, setSiteState] = useState({ busy: false, msg: "" });
  const [aboutState, setAboutState] = useState({ busy: false, msg: "", draft: "" });
  const [issues, setIssues] = useState(null); // null = not checked yet
  const [checkBusy, setCheckBusy] = useState(false);
  const [submit, setSubmit] = useState(null); // {name, email} while the send panel is open
  const [done, setDone] = useState("");
  const [savedDraft, setSavedDraft] = useState(null); // an unfinished proposal from last time
  const [draft, setDraft] = useState(null); // { id, k, link } once saved to the hub
  const [draftPanel, setDraftPanel] = useState(null); // { name, email } while asking who it belongs to
  const [draftMsg, setDraftMsg] = useState("");
  const [limitMsg, setLimitMsg] = useState(null); // {label, max, tried} when a box goes over its limit
  useEffect(() => {
    const on = (e) => setLimitMsg((cur) => cur || e.detail);
    window.addEventListener("proposal-limit", on);
    return () => window.removeEventListener("proposal-limit", on);
  }, []);
  const [sendTo, setSendTo] = useState(record ? (record.submittedBy && record.submittedBy.email) || "" : "");
  const loaded = useRef(false);

  // Keep a draft in this browser so nothing is lost on refresh.
  useEffect(() => {
    if (review) return;
    try {
      // Opened from a "Carry on with the draft" link: load that saved draft.
      const qs = new URLSearchParams(window.location.search);
      if (qs.get("draft") && qs.get("k")) {
        fetch(`/api/proposals/draft?id=${encodeURIComponent(qs.get("draft"))}&k=${encodeURIComponent(qs.get("k"))}`, { cache: "no-store" })
          .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
          .then(({ ok, j }) => {
            if (!ok) { setDraftMsg(j.error || "That draft link isn't valid any more."); return; }
            setP(normalise(j.data));
            setDraft({ id: j.id, k: j.k, link: window.location.href, savedBy: j.savedBy });
            setDraftMsg(j.copy ? `You’re editing the saved copy “${j.name}”. Save draft updates the saved copy; to make a new one from it, use “Start from” on a new form instead.` : j.submitted ? "This draft has already been sent for proof-reading. Any changes here would need sending again." : `Draft opened. Last saved ${new Date(j.updatedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.`);
          }).catch(() => setDraftMsg("Couldn't open that draft. Try the link again."));
        return;
      }
      // Always open on a clean proposal. An unfinished one is kept aside and offered back,
      // so nothing is lost if the page was closed by mistake.
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (d && (d.clientName || d.roleTitle || d.about || d.understanding)) setSavedDraft(d);
    } catch {}
  }, []);
  useEffect(() => {
    // Only start saving once something has been typed into this new proposal.
    if (!loaded.current) { loaded.current = JSON.stringify(p) !== JSON.stringify(blankProposal()); if (!loaded.current) return; }
    if (review) return;
    const t = setTimeout(() => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(p)); } catch {} }, 400);
    return () => clearTimeout(t);
  }, [p]);

  const set = (path, value) => setP((cur) => setIn(cur, path, value));
  const pickPhoto = (key, url) => setP((cur) => ({ ...cur, [key]: url, photoPos: { ...(cur.photoPos || {}), [key]: undefined } }));
  const pRef = useRef(p);
  pRef.current = p;
  const f = { p, set, setPage };
  // A page's picture, chosen in that page's own section.
  const pic = (k, label) => {
    const slot = PHOTO_SLOTS.find((x) => x.key === k);
    return <PhotoSlotPicker p={p} setP={setP} slot={slot} page={slot.page || "title"} setPage={setPage} stock={STOCK_PHOTOS} fits={photoFits} label={label} />;
  };

  // Links used in the PDF (e.g. "View Media"), so they also work in the preview.
  const [ctx, setCtx] = useState({});
  useEffect(() => {
    fetch("/api/proposals/context", { cache: "no-store" }).then((r) => r.json()).then((j) => setCtx(j || {})).catch(() => {});
  }, []);
  const pages = useMemo(() => proposalPages(p, ctx), [p, ctx]);
  const current = pages.find((x) => x.key === page) || pages[0];

  function pickConsultant(which, name) {
    setP((cur) => {
      let next = setIn(cur, `consultant${which}`, name);
      const c = `c${which}`;
      const prev = cur[c] || {};
      next = setIn(next, `${c}.name`, name);
      if (!prev.email || prev.email === emailFor(prev.name)) next = setIn(next, `${c}.email`, emailFor(name));
      return next;
    });
  }
  function setTeamSize(n) {
    setP((cur) => ({ ...cur, consultantCount: n, twoConsultants: n >= 2 }));
    setPage("credentials");
  }

  async function downloadPdf() {
    setBusy("Building PDF…");
    try {
      const res = await fetch("/api/proposals/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposal: p }),
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const name = `Proposal - ${(p.clientName || "Client").trim()} - ${(p.roleTitle || "Role").trim()}.pdf`.replace(/[\\/:*?"<>|]+/g, "");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      alert("Sorry, the PDF didn't build. Try again in a moment.");
    } finally {
      setBusy("");
    }
  }

  // ---- save a draft to the hub (with a link to come back to it) ----
  async function saveDraft(who) {
    setBusy("Saving draft…"); setDraftMsg("");
    try {
      const res = await fetch("/api/proposals/draft", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: draft && draft.id, key: draft && draft.k, proposal: p, name: who && who.name, email: who && who.email }),
      });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error);
      setDraft({ id: r.id, k: r.k, link: r.link, savedBy: (draft && draft.savedBy) || who });
      setDraftPanel(null);
      try { window.history.replaceState(null, "", `/proposals?draft=${r.id}&k=${r.k}`); } catch {}
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      const t = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      setDraftMsg(r.emailed ? `Draft saved at ${t}. We've emailed you a link so you can carry on from any computer.` : `Draft saved at ${t}.`);
    } catch (e) {
      setDraftMsg(e.message || "Couldn't save the draft. Try again in a moment.");
    } finally { setBusy(""); }
  }

  function startAgain() {
    if (!confirm("Clear this proposal and start a new one?")) return;
    setP(blankProposal());
    setPage("title");
    setOpen("client");
    setDraft(null); setDraftMsg("");
    try { window.history.replaceState(null, "", "/proposals/new"); } catch {}
  }

  // ---- client website: photos + logo ----
  async function findFromWebsite() {
    if (!p.clientWebsite.trim()) { setSiteState({ busy: false, msg: "Add the client's website address first." }); return; }
    setSiteState({ busy: true, msg: "Reading the website and picking photos… this takes up to a minute." });
    draftAboutFromWebsite();
    try {
      const res = await fetch("/api/proposals/scrape", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: p.clientWebsite, company: p.clientName }),
      });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error || "Couldn't read that website.");
      setP((cur) => {
        let next = { ...cur, sitePhotos: r.photos || [] };
        next = { ...next, ...assignPhotos(r.photos || []) };
        if (r.logo && !cur.clientLogo) next.clientLogo = r.logo;
        return next;
      });
      const n = (r.photos || []).length;
      const slotsFilled = Object.keys(assignPhotos(r.photos || [])).length;
      setSiteState({
        busy: false,
        msg: `${n ? `Found ${n} usable photo${n === 1 ? "" : "s"} and placed ${slotsFilled} of ${PHOTO_SLOTS.length}.` : "No usable photos on that site, so our own photos stay in."}${slotsFilled < PHOTO_SLOTS.length && n ? " The other spots keep our photos, as the site didn't have enough suitable pictures big enough to stay sharp." : ""} ${r.logo ? `Logo found (${r.logoSource}).` : "No logo found. Please upload it below."} Swap any picture in that page’s section.`,
      });
      setPage("title");
    } catch (e) {
      setSiteState({ busy: false, msg: e.message });
    }
  }

  // ---- client website: About section draft ----
  async function draftAboutFromWebsite() {
    if (!p.clientWebsite.trim()) { setAboutState({ busy: false, msg: "Add the client's website address first (section 1).", draft: "" }); return; }
    setAboutState({ busy: true, msg: "Writing the About section from the client's website…", draft: "" });
    try {
      const res = await fetch("/api/proposals/about", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: p.clientWebsite, company: p.clientName }),
      });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error || "Couldn't write the About section.");
      if (!r.about || !r.about.trim()) throw new Error("The draft came back empty. Please try again.");
      if (!(pRef.current.about || "").trim()) {
        set("about", r.about);
        setAboutState({ busy: false, msg: "Drafted from the client's website. Read it through and edit anything that isn't right.", draft: "" });
      } else {
        setAboutState({ busy: false, msg: "A new draft from the website is ready. Your current text has been kept.", draft: r.about });
      }
    } catch (e) {
      setAboutState({ busy: false, msg: e.message, draft: "" });
    }
  }

  // ---- spelling and grammar ----
  async function runCheck() {
    setCheckBusy(true);
    try {
      const res = await fetch("/api/proposals/proofread", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: textFields(p) }),
      });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error);
      setIssues(r.issues || []);
      return r.issues || [];
    } catch (e) {
      alert(e.message || "The check didn't work this time.");
      return null;
    } finally {
      setCheckBusy(false);
    }
  }
  function applyFix(i) {
    const it = issues[i];
    const cur = String(getIn(p, it.field) || "");
    set(it.field, cur.replace(it.find, it.replace));
    setIssues(issues.filter((_, j) => j !== i));
  }

  // ---- sending ----
  async function sendForProofing() {
    if (!submit.email.trim()) { alert("Add your email so the finished proposal can come back to you."); return; }
    setBusy("Sending…");
    try {
      const res = await fetch("/api/proposals/submit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposal: p, submitter: submit, draft: draft ? { id: draft.id, k: draft.k } : null }),
      });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(r.error || (res.status === 401 ? "You've been signed out of the hub. Refresh the page, sign in again, then press Send." : `Sorry, it didn't send (error ${res.status}). Try again in a moment.`));
      setSubmit(null);
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      setDone("Sent for proof-reading. You'll get the finished PDF by email once it's been checked.");
    } catch (e) {
      alert(e.message || "Sorry, it didn't send. Try again in a moment.");
    } finally {
      setBusy("");
    }
  }

  async function reviewAction(action, label) {
    if (action === "send-consultant" && !sendTo.trim()) { alert("Add the consultant's email."); return; }
    setBusy(label);
    try {
      const res = await fetch(`/api/proposals/${record.id}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ k: record.key, action, data: p, to: sendTo }),
      });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error);
      onRecord && onRecord(r);
      setDone(action === "save" ? "Changes saved and the PDF updated." : action === "send-check" ? "Sent to the final checker." : `Sent to ${sendTo}.`);
    } catch (e) {
      alert(e.message || "Something went wrong.");
    } finally {
      setBusy("");
    }
  }

  const size = teamSize(p);
  const two = size >= 2;
  // Opening a section also shows its page in the preview.
  const SECTION_PAGE = { client: "title", consultants: "title", understanding: "understanding", about: "about", role: "role", approach: "approach",
    branded: "branded", candidate: "candidate", search: "search", credentials: "credentials", terms: "terms", appendices: "appendices", pictures: "title", nextend: "next" };
  const toggle = (k) => {
    if (open !== k && SECTION_PAGE[k]) setPage(SECTION_PAGE[k]);
    setOpen((o) => (o === k ? "" : k));
  };
  const benefits = p.benefits && p.benefits.length ? p.benefits : [""];

  return (
    <div className="peditor">
      {limitMsg ? (
        <div className="modal-back" role="dialog" aria-modal="true" onClick={() => setLimitMsg(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Character limit reached</h3>
            <p><strong>{limitMsg.label}</strong> can be up to {limitMsg.max.toLocaleString("en-GB")} characters so it fits on the page.
              {limitMsg.tried > limitMsg.max + 1 ? ` The text was ${limitMsg.tried.toLocaleString("en-GB")} characters, so everything after the limit has been cut off.` : " Anything more won't fit."}</p>
            <p className="hint">Shorten the wording to make room for anything else you want to say.</p>
            <div className="actions"><button className="btn btn-primary" type="button" onClick={() => setLimitMsg(null)} autoFocus>OK</button></div>
          </div>
        </div>
      ) : null}
      <div className="pform">
        {!review ? <MarketingAccess onDownload={downloadPdf} busy={busy === "Building PDF…" ? busy : ""} /> : null}
        {savedDraft && !review ? (
          <div className="done-msg" style={{ marginBottom: 14 }}>
            You have an unfinished proposal{savedDraft.clientName ? ` for ${savedDraft.clientName}` : ""}{savedDraft.roleTitle ? ` (${savedDraft.roleTitle})` : ""}.{" "}
            <button type="button" className="link" onClick={() => { setP(normalise(savedDraft)); setSavedDraft(null); }}>Carry on with it</button>
            {" or "}
            <button type="button" className="link" onClick={() => { try { localStorage.removeItem(DRAFT_KEY); } catch {} setSavedDraft(null); }}>start fresh</button>.
          </div>
        ) : null}
        {!review ? (
          <Section title="Start from one already made (optional)" open={open === "start"} onToggle={() => toggle("start")} done>
            <p className="hint" style={{ marginTop: 0 }}>Start from a proposal or saved copy (copies everything), or from a candidate pack for the same client and role (copies the client, logo, About text, role details, salary, benefits, consultant and photos).</p>
            <StartFrom target="proposal" onPick={(data, item) => {
              setP(normalise(data));
              setPage("title");
              return item.from === "candidate"
                ? "Copied the client, logo, About text, role details, salary, benefits, consultant and photos from the candidate pack. Now add the parts only a proposal has."
                : `Copied “${item.name || `${item.client} – ${item.role}`}” in full. Change the details for this client and role.`;
            }} />
          </Section>
        ) : null}

        <Section title="1. Client & role" open={open === "client"} onToggle={() => toggle("client")} done={!!(p.clientName && p.roleTitle)}>
          <Text label="Client name" path="clientName" max={LIMITS.clientName} page="title" placeholder="e.g. Westmarq" {...f} />
          <Text label="Role title" path="roleTitle" page="title" placeholder="e.g. Chief Technology Officer" {...f}
            hint="Shown on the title page as “For the Appointment of …” unless you change the subtitle below." />
          <div className="subgroup">
            <h3 className="group-title">Title page wording</h3>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 160px" }}><Text label="Title (green part)" path="tx.title1" max={30} page="title" placeholder="Recruitment" {...f} /></div>
              <div style={{ flex: "1 1 160px" }}><Text label="Title (white part)" path="tx.title2" max={30} page="title" placeholder="Proposal" {...f} /></div>
            </div>
            <Text label="Subtitle" path="tx.sub" max={90} page="title" placeholder={`For the Appointment of ${p.roleTitle || "…"}`} {...f}
              hint="Leave these empty to use the standard wording shown in grey." />
          </div>
          <Text label="Client website" path="clientWebsite" type="url" page="title" placeholder="e.g. www.westmarq.co.uk" {...f} />
          <div className="row">
            <button type="button" className="btn btn-ghost btn-small" onClick={findFromWebsite} disabled={siteState.busy}>
              {siteState.busy ? "Looking…" : "Get photos, logo & About text from the website"}
            </button>
            {siteState.msg ? <div className="hint">{siteState.msg}{!siteState.busy && /photo/i.test(siteState.msg) ? <div style={{ marginTop: 6 }}><strong>Note: Marketing will finalise all imagery and upload more images should there not be enough from the client’s website.</strong></div> : null}</div> : <div className="hint">Pulls the client’s logo and general photos (no headshots or news pictures) and places them on the pages, and drafts the About section from their website.</div>}
          </div>
          <div className="row">
            <label className="label"><span>Client logo <span className="opt">(found automatically, or upload a PNG/SVG)</span></span></label>
            <input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" onChange={async (e) => {
              const file = e.target.files && e.target.files[0];
              if (!file) return;
              set("clientLogo", await readImage(file, 1200, "image/png"));
              setPage("title");
            }} />
            {p.clientLogo ? (
              <div className="logo-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.clientLogo} alt="Client logo" />
                <button type="button" className="link" onClick={() => set("clientLogo", "")}>Remove</button>
              </div>
            ) : null}
          </div>
          {p.clientLogo ? (
            <div className="row">
              <label className="label" htmlFor="logoSize"><span>Logo size <span className="opt">({Number(p.logoSize) || 100}%)</span></span></label>
              <input id="logoSize" type="range" min={60} max={250} step={5} value={Number(p.logoSize) || 100} style={{ width: "100%" }}
                onChange={(e) => { set("logoSize", Number(e.target.value)); setPage("title"); }} />
              {(Number(p.logoSize) || 100) !== 100 ? <button type="button" className="link" onClick={() => set("logoSize", 100)}>Back to standard size</button> : null}
            </div>
          ) : null}
          <Check label="Show the logo in white" path="logoWhite" page="title" {...f}
            hint="The logo appears in its own colours. Tick this if it has dark lettering that won’t show up on the dark background." />
          <Check label="Is this an NDA-led confidential search?" path="nda" page="contents" {...f}
            hint="Removes the Branded Campaigns page and “Branded Media Adverts”, and renumbers the contents." />
          {pic("photoTitle", "Title page picture")}
        </Section>

        <Section title="2. Consultant(s)" open={open === "consultants"} onToggle={() => toggle("consultants")} done={!!p.consultant1}>
          <div className="row">
            <label className="label" htmlFor="consultant1"><span>Consultant</span></label>
            <select id="consultant1" className="select" value={p.consultant1} onFocus={() => setPage("title")} onChange={(e) => pickConsultant(1, e.target.value)}>
              <option value="">Select a consultant</option>
              {withCurrent(PROPOSAL_CONSULTANTS, p.consultant1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="row">
            <label className="label" htmlFor="teamsize"><span>How many consultants on this proposal?</span></label>
            <select id="teamsize" className="select" value={size} onChange={(e) => setTeamSize(Number(e.target.value))}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <div className="hint">With more than one, the title page shows all the names (no email). With three or four, the Your Specialists page shows a column each, without the “About me” text.</div>
          </div>
          {[2, 3, 4].filter((n) => n <= size).map((n) => (
            <div className="row" key={n}>
              <label className="label" htmlFor={`consultant${n}`}><span>{["", "", "Second", "Third", "Fourth"][n]} consultant</span></label>
              <select id={`consultant${n}`} className="select" value={p[`consultant${n}`] || ""} onFocus={() => setPage("title")} onChange={(e) => pickConsultant(n, e.target.value)}>
                <option value="">Select a consultant</option>
                {withCurrent(PROPOSAL_CONSULTANTS, p[`consultant${n}`]).filter((c) => c === p[`consultant${n}`] || ![1, 2, 3, 4].some((m) => m !== n && m <= size && p[`consultant${m}`] === c)).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          ))}
          {!two ? <Text label="Email on the title page" path="c1.email" max={LIMITS.email} page="title" {...f} /> : null}
        </Section>

        <Section title="3. Our Understanding" open={open === "understanding"} onToggle={() => toggle("understanding")} done={!!p.understanding}>
          <Text label="Our understanding of the brief" path="understanding" max={LIMITS.understanding} multiline rows={12} page="understanding" {...f}
            hint="Start a new line for a new paragraph." />
          {pic("photoUnderstanding", "Our Understanding picture")}
        </Section>

        <Section title={`4. About ${p.clientName || "the client"}`} open={open === "about"} onToggle={() => toggle("about")} done={!!p.about}>
          <Text label="About the client" path="about" max={LIMITS.about} multiline rows={12} page="about" {...f} hint="Start a new line for a new paragraph." />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: -6 }}>
            <button type="button" className="btn btn-ghost btn-small" onClick={draftAboutFromWebsite} disabled={aboutState.busy}>
              {aboutState.busy ? "Writing…" : p.about ? "Redraft from the website" : "Draft from the website"}
            </button>
            {aboutState.draft ? (
              <button type="button" className="btn btn-primary btn-small" onClick={() => { set("about", aboutState.draft); setAboutState({ busy: false, msg: "Replaced with the website draft. Edit as needed.", draft: "" }); setPage("about"); }}>
                Use the new draft
              </button>
            ) : null}
          </div>
          {aboutState.msg ? <div className="hint">{aboutState.msg}</div> : null}
          {aboutState.draft ? <div className="hint" style={{ whiteSpace: "pre-line", background: "#f6f6f6", padding: 10, borderRadius: 8 }}>{aboutState.draft}</div> : null}
          {pic("photoAbout", "About page picture")}
        </Section>

        <Section title="5. Role Profile" open={open === "role"} onToggle={() => toggle("role")} done={p.multiRole ? (p.roles || []).every((r) => r.jobTitle && r.profile) : !!(p.jobTitle && p.roleProfile)}>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={!!p.multiRole} onChange={(e) => {
                const on = e.target.checked;
                set("multiRole", on);
                // First time: the role already filled in becomes Role 1, with an empty Role 2.
                if (on && !(p.roles || []).length) {
                  set("roles", [{ jobTitle: p.jobTitle, location: p.location, reportingTo: p.reportingTo, directReports: p.directReports, noDirectReports: !!p.noDirectReports,
                    salary: p.salary, contract: p.contract, profile: String(p.roleProfile || "").slice(0, roleProfileLimit(2)) }, blankRole()]);
                }
                setPage("role");
              }} />
              Multiple roles
            </label>
            <div className="hint">Tick if the proposal covers more than one role. The page becomes “The Roles” and “Role Profiles”, with the details below for each role.</div>
          </div>
          {p.multiRole ? (
            <>
              {(p.roles || []).map((r, i) => {
                const lim = roleProfileLimit((p.roles || []).length);
                return (
                  <div key={i} className="subgroup">
                    <div className="row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <strong>Role {i + 1}</strong>
                      {(p.roles || []).length > 2 ? <button type="button" className="link" onClick={() => { set("roles", p.roles.filter((_, j) => j !== i)); setPage("role"); }}>Remove role</button> : null}
                    </div>
                    <Text label="Job title" path={`roles.${i}.jobTitle`} max={LIMITS.jobTitle} page="role" {...f} />
                    <Text label="Location" path={`roles.${i}.location`} max={LIMITS.location} page="role" placeholder="e.g. Barnsley, 3–4 days per week on site" {...f} />
                    <Text label="Reporting to" path={`roles.${i}.reportingTo`} max={LIMITS.reportingTo} page="role" {...f} />
                    {!r.noDirectReports ? <Text label="Direct reports" path={`roles.${i}.directReports`} max={LIMITS.directReports} page="role" {...f} /> : null}
                    <Check label="No direct reports (remove this line)" path={`roles.${i}.noDirectReports`} page="role" {...f} />
                    <Text label="Salary" path={`roles.${i}.salary`} max={LIMITS.salary} page="role" placeholder="e.g. £90,000–£110,000" {...f} />
                    <Text label="Contract" path={`roles.${i}.contract`} max={LIMITS.contract} page="role" placeholder="e.g. Permanent, full-time" {...f} />
                    <Text label="Role profile" path={`roles.${i}.profile`} max={lim} multiline rows={6} page="role" {...f}
                      hint={`Shown under the role title on the right. Up to ${lim.toLocaleString("en-GB")} characters with ${(p.roles || []).length} roles.`} />
                  </div>
                );
              })}
              {(p.roles || []).length < MAX_ROLES ? (
                <button type="button" className="btn btn-ghost btn-small" style={{ marginBottom: 16 }} onClick={() => {
                  const n = p.roles.length + 1;
                  // More roles share the space, so the profiles get a smaller limit.
                  set("roles", [...p.roles.map((r) => ({ ...r, profile: String(r.profile || "").slice(0, roleProfileLimit(n)) })), blankRole()]);
                  setPage("role");
                }}>+ Add another role</button>
              ) : null}
              {(p.roles || []).length < MAX_ROLES ? <div className="hint" style={{ marginTop: -8, marginBottom: 16 }}>Adding a role shortens each role profile to fit: {[2, 3, 4].map((n) => `${n} roles ${roleProfileLimit(n)}`).join(", ")} characters.</div> : null}
              <LinesBox label="Benefits (all roles)" path="benefits" max={LIMITS.benefits} each={LIMITS.benefit} placeholder="Benefit" page="role" {...f} hint={benefits.filter((b) => String(b).trim()).length > 4 ? "Shown in two columns." : ""} />
            </>
          ) : (
            <>
              <Text label="Job title" path="jobTitle" max={LIMITS.jobTitle} page="role" {...f} />
              <Text label="Location" path="location" max={LIMITS.location} page="role" placeholder="e.g. Barnsley, 3–4 days per week on site" {...f} />
              <Text label="Reporting to" path="reportingTo" max={LIMITS.reportingTo} page="role" {...f} />
              {!p.noDirectReports ? <Text label="Direct reports" path="directReports" max={LIMITS.directReports} page="role" {...f} /> : null}
              <Check label="No direct reports (remove this line)" path="noDirectReports" page="role" {...f} />
              <Text label="Salary" path="salary" max={LIMITS.salary} page="role" placeholder="e.g. £90,000–£110,000" {...f} />
              <Text label="Contract" path="contract" max={LIMITS.contract} page="role" placeholder="e.g. Permanent, full-time" {...f} />
              <LinesBox label="Benefits" path="benefits" max={LIMITS.benefits} each={LIMITS.benefit} placeholder="Benefit" page="role" {...f} hint={benefits.filter((b) => String(b).trim()).length > 4 ? "Shown in two columns." : ""} />
              <Text label="Role profile" path="roleProfile" max={LIMITS.roleProfile} multiline rows={12} page="role" {...f} hint="Leave a blank line between paragraphs." />
            </>
          )}
          {pic("photoRole", "Role Profile picture")}
        </Section>

        <Section title="6. Our Approach" open={open === "approach"} onToggle={() => toggle("approach")} done>
          <p className="hint" style={{ marginTop: 0 }}>Our standard wording is already in. Change it if this search needs something different.</p>
          {APPROACH.map((a) => (
            <div key={a.key}>
              <Text label={a.title} path={a.key} max={LIMITS.approach} multiline rows={5} page="approach" {...f} />
              {p[a.key] !== a.text ? <button type="button" className="link" style={{ marginTop: -10, marginBottom: 16 }} onClick={() => set(a.key, a.text)}>Reset to standard wording</button> : null}
            </div>
          ))}
          {pic("photoApproach", "Our Approach banner picture")}
        </Section>

        {!p.nda ? (
          <Section title="7. Branded Campaigns" open={open === "branded"} onToggle={() => toggle("branded")} done>
            <BrandedAdPicker p={p} set={set} setPage={setPage} />
            <BrandedAdPicker p={p} set={set} setPage={setPage} second />
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPage("branded")}>Show this page</button>
          </Section>
        ) : null}

        {full ? (
          <Section title="Back-office pictures" open={open === "candidate"} onToggle={() => toggle("candidate")} done>
            <CandidatePictures p={p} set={set} setP={setP} setPage={setPage} />
          </Section>
        ) : null}

        <Section title={`${p.nda ? 7 : 8}. Search Process`} open={open === "search"} onToggle={() => toggle("search")} done>
          <Text label="Projected timeframe" path="timeframe" max={LIMITS.timeframe} page="search" {...f} />
          {pic("photoSearch", "Search Process banner picture")}
        </Section>

        <Section title={`${p.nda ? 8 : 9}. Credentials`} open={open === "credentials"} onToggle={() => toggle("credentials")} done={size >= 3 ? !!p.c1.title : !!p.c1.about}>
          {Array.from({ length: size }, (_, i) => i + 1).map((n) => {
            const c = `c${n}`;
            const name = p[`consultant${n}`];
            return (
              <div key={n} className="subgroup">
                <h3 className="group-title">{name || ["", "Consultant", "Second consultant", "Third consultant", "Fourth consultant"][n]}</h3>
                {!name ? <p className="hint">Choose the consultant in section 2 first; their headshot is added automatically.</p> : null}
                <Text label="Job title" path={`${c}.title`} max={LIMITS.consultantTitle} page="credentials" placeholder="e.g. Senior Business Director" {...f} />
                <Text label="Email" path={`${c}.email`} max={LIMITS.email} page="credentials" {...f} />
                <Text label="Phone" path={`${c}.phone`} max={LIMITS.phone} page="credentials" placeholder="e.g. 07710 096 839" {...f} />
                {size <= 2 ? <Text label="About me" path={`${c}.about`} max={two ? LIMITS.aboutTwo : LIMITS.aboutOne} multiline rows={two ? 6 : 10} page="credentials" {...f} /> : null}
                {two ? (
                  <Text label="Recent placements" path={`${c}.placements`} max={LIMITS.placements} page="credentials" {...f}
                    placeholder="Managing Director | Commercial Manager | Sales Manager"
                    hint="Put a | (the key above Enter, with Shift) between each role, with a space either side." />
                ) : null}
              </div>
            );
          })}
        </Section>

        <Section title={`${p.nda ? 9 : 10}. Terms & Fees`} open={open === "terms"} onToggle={() => toggle("terms")} done>
          <Text label="Fee line" path="feeLine" max={LIMITS.feeLine} page="terms" placeholder="Fee | 25% + VAT of package" {...f} hint="Type it exactly as you want it to read. No full stop is added." />
          {p.feeLine !== "Fee | 25% + VAT of package" ? <button type="button" className="link" style={{ marginTop: -10, marginBottom: 16 }} onClick={() => set("feeLine", "Fee | 25% + VAT of package")}>Reset to standard wording</button> : null}
          <Text label="Payment terms" path="paymentTerms" max={LIMITS.paymentTerms} multiline rows={4} page="terms" {...f} hint="One bullet point per line (up to 5)." />
          {p.paymentTerms !== PAYMENT_TERMS ? <button type="button" className="link" style={{ marginTop: -10, marginBottom: 16 }} onClick={() => set("paymentTerms", PAYMENT_TERMS)}>Reset to standard wording</button> : null}
          <Text label="Note under the payment terms" path="paymentNote" max={LIMITS.paymentNote} multiline rows={2} page="terms" {...f} optional />
          {p.paymentNote !== PAYMENT_NOTE ? <button type="button" className="link" style={{ marginTop: -10, marginBottom: 16 }} onClick={() => set("paymentNote", PAYMENT_NOTE)}>Reset to standard wording</button> : null}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 160px" }}><Text label="Guarantee period (weeks)" path="guaranteeWeeks" max={LIMITS.weeks} page="terms" placeholder="16" {...f} /></div>
            <div style={{ flex: "1 1 160px" }}><Text label="Payment due (days from invoice)" path="paymentDays" max={LIMITS.days} page="terms" placeholder="30" {...f} /></div>
          </div>
          <CoveredBox p={p} set={set} setPage={setPage} />
          {pic("photoTerms", "Terms & Fees picture")}
        </Section>

        <Section title={`${p.nda ? 10 : 11}. Appendices`} open={open === "appendices"} onToggle={() => toggle("appendices")} done>
          <p className="hint" style={{ marginTop: 0 }}>The Appendices page is a standard page. Edit the titles, attach the documents, or add more (up to 6). Remove them all to leave the page out.</p>
          <>
              {(p.appendices || []).map((a, i) => (
                <div key={i} className="subgroup">
                  <Text label={`Appendix ${i + 1} title`} path={`appendices.${i}.title`} max={LIMITS.appendixTitle} page="appendices" {...f} />
                  <div className="row">
                    <label className="label"><span>Document</span></label>
                    <input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*" onChange={async (e) => {
                      const file = e.target.files && e.target.files[0];
                      if (!file) return;
                      if (file.size > 4 * 1024 * 1024) { alert("Please keep documents under 4 MB."); return; }
                      const fd = new FormData(); fd.append("file", file);
                      const res = await fetch("/api/proposals/upload", { method: "POST", body: fd });
                      const r = await res.json();
                      if (!res.ok) { alert(r.error || "Upload failed."); return; }
                      set(`appendices.${i}.link`, r.url); set(`appendices.${i}.file`, r.name); setPage("appendices");
                    }} />
                    {a.link ? <div className="hint">Linked: {a.file || a.link} <button type="button" className="link" onClick={() => { set(`appendices.${i}.link`, ""); set(`appendices.${i}.file`, ""); }}>Remove</button></div>
                      : <div className="hint">The “View” button in the PDF opens this document. Or paste a link instead:</div>}
                    {!a.link ? <input className="input" style={{ marginTop: 6 }} placeholder="https://…" defaultValue="" onBlur={(e) => e.target.value.trim() && set(`appendices.${i}.link`, e.target.value.trim())} /> : null}
                  </div>
                  <button type="button" className="link" onClick={() => set("appendices", p.appendices.filter((_, j) => j !== i))}>Remove appendix</button>
                </div>
              ))}
              {(p.appendices || []).length < 6 ? (
                <button type="button" className="btn btn-ghost btn-small" onClick={() => set("appendices", [...(p.appendices || []), { title: "", link: "" }])}>+ Add an appendix</button>
              ) : null}
          </>
          {pic("photoAppendix", "Appendices picture (in the circle)")}
        </Section>

        <Section title={`${p.nda ? 11 : 12}. Next Steps & End pictures`} open={open === "nextend"} onToggle={() => toggle("nextend")} done>
          {pic("photoNext", "Next Steps picture")}
          {pic("photoEnd", "End page picture (faint circle)")}
        </Section>

        <Section title={`${p.nda ? 12 : 13}. Add more pages${full && (p.extraPages || []).length ? ` (${(p.extraPages || []).length} added)` : !full && ((p.pageRequest || {}).files || []).length ? ` (${p.pageRequest.files.length} document${p.pageRequest.files.length === 1 ? "" : "s"})` : ""}`} open={open === "extra"} onToggle={() => toggle("extra")} done>
          {full ? <><RequestedPages p={p} /><PageBuilder kind="proposal" p={p} setP={setP} setPage={setPage} pages={pages} /></> : <PageRequest p={p} setP={setP} />}
        </Section>

        {full ? (
          <Section title={`Edit page wording${Object.keys(p.pageText || {}).length ? ` (${Object.keys(p.pageText).length} page${Object.keys(p.pageText).length === 1 ? "" : "s"} changed)` : ""} (marketing team)`} open={open === "wording"} onToggle={() => toggle("wording")} done>
            <PageWording p={p} setP={setP} setPage={setPage} pages={pages} />
          </Section>
        ) : null}


        {issues ? (
          <div className="issues">
            <div className="issues-head">{issues.length ? `${issues.length} thing${issues.length === 1 ? "" : "s"} to check` : "No spelling or grammar mistakes found."}</div>
            {issues.map((it, i) => (
              <div key={i} className="issue">
                <div className="issue-field">{fieldName(it.field)}</div>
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
              <div className="row"><label className="label"><span>Your name</span></label>
                <input className="input" value={submit.name} onChange={(e) => setSubmit({ ...submit, name: e.target.value })} /></div>
              <div className="row"><label className="label"><span>Your email (the finished PDF comes back here)</span></label>
                <input className="input" type="email" value={submit.email} onChange={(e) => setSubmit({ ...submit, email: e.target.value })} /></div>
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
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={() => reviewAction("send-check", "Sending…")} disabled={!!busy}>{busy || "Send to final checker"}</button>
            </div>
            <div className="row" style={{ marginTop: 10 }}>
              <label className="label"><span>Consultant’s email</span></label>
              <input className="input" type="email" value={sendTo} onChange={(e) => setSendTo(e.target.value)} />
            </div>
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={() => { if (confirm(`Send the finished proposal to ${sendTo}?`)) reviewAction("send-consultant", "Sending…"); }} disabled={!!busy}>Send to consultant</button>
              <button type="button" className="btn btn-ghost" onClick={downloadPdf} disabled={!!busy}>Download PDF</button>
            </div>
          </>
        ) : (
          <>
            <div className="actions">
              <button type="button" className="btn btn-ghost" onClick={runCheck} disabled={checkBusy}>{checkBusy ? "Checking…" : "Check spelling & grammar"}</button>
              <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => {
                if (draft) saveDraft(null);
                else setDraftPanel({ name: p.consultant1 || "", email: p.c1.email || emailFor(p.consultant1) || "" });
              }}>{busy === "Saving draft…" ? busy : "Save draft"}</button>
            </div>
            {draftPanel ? (
              <div className="psec open send-panel">
                <div className="psec-body" style={{ borderTop: 0 }}>
                  <h3 className="group-title" style={{ marginTop: 0 }}>Save draft</h3>
                  <p className="hint" style={{ marginTop: 0 }}>We’ll email you a link so you can carry on from any computer.</p>
                  <div className="row"><label className="label"><span>Your name</span></label>
                    <input className="input" value={draftPanel.name} onChange={(e) => setDraftPanel({ ...draftPanel, name: e.target.value })} /></div>
                  <div className="row"><label className="label"><span>Your email</span></label>
                    <input className="input" type="email" value={draftPanel.email} onChange={(e) => setDraftPanel({ ...draftPanel, email: e.target.value })} /></div>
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
              <button type="button" className="btn btn-ghost" onClick={startAgain}>Start a new proposal</button>
            </div>
            <p className="hint">{draft ? "Press Save draft to update your saved copy." : "Your work is kept in this browser as you go. Save draft keeps a copy you can open from any computer."}</p>
          </>
        )}
      </div>

      <div className="ppreview">
        <div className="ptabs">
          {pages.map((pg, i) => (
            <button key={pg.key} type="button" className={"tab" + (pg.key === current.key ? " on" : "")} onClick={() => setPage(pg.key)}>
              {i + 1}. {pg.label}
            </button>
          ))}
        </div>
        <ScaledPage>{current.el}</ScaledPage>
        <div className="preview-note">Page {pages.indexOf(current) + 1} of {pages.length} · 1920 × 1080</div>
      </div>
    </div>
  );
}

// Shows a 1920 x 1080 page shrunk to fit the column.
// Dropdown of our branded ads from the Drive folder, labelled "Client – Job title", A–Z by client.
// "Everything Covered." ticks on the Terms page: the standard three can be taken off, and more added.
const COVERED_STD = ["Branded Media Adverts", "Candidate Pack", "NDA-led Search"];
function CoveredBox({ p, set, setPage }) {
  const def = [!p.nda ? "Branded Media Adverts" : null, "Candidate Pack", "NDA-led Search"].filter(Boolean);
  const cur = (typeof p.covered === "string" ? (p.covered === "" ? [] : p.covered.split("\n")) : def).map((t) => (/^NDA Led Search$/i.test(t.trim()) ? "NDA-led Search" : t));
  const extraAt = cur.map((t, j) => (COVERED_STD.includes(t.trim()) ? -1 : j)).filter((j) => j >= 0);
  const extras = extraAt.map((j) => cur[j]);
  // An empty list is "", and one empty box being typed into is " " so it doesn't vanish.
  const save = (list) => { set("covered", list.length === 1 && list[0] === "" ? " " : list.join("\n")); setPage("terms"); };
  return (
    <div className="row">
      <label className="label"><span>Everything Covered (ticks on the page)</span></label>
      {COVERED_STD.map((t) => (
        <label key={t} className="check">
          <input type="checkbox" checked={cur.some((x) => x.trim() === t)} onChange={(e) => save(e.target.checked ? [...COVERED_STD.filter((x) => x === t || cur.some((y) => y.trim() === x)), ...extras] : cur.filter((x) => x.trim() !== t))} />
          {t}
        </label>
      ))}
      {extras.map((t, i) => (
        <div key={i} style={{ display: "flex", gap: 8, marginTop: 6 }}>
          <input className="input" value={t} maxLength={60} placeholder="e.g. Psychometric Testing" onFocus={() => setPage("terms")}
            onChange={(e) => { const n = cur.slice(); n[extraAt[i]] = e.target.value.replace(/\n/g, " "); save(n); }} />
          <button type="button" className="link muted" onClick={() => save(cur.filter((_, j) => j !== extraAt[i]))}>Remove</button>
        </div>
      ))}
      {cur.length < 6 ? (
        <button type="button" className="btn btn-ghost btn-small" style={{ marginTop: 8, alignSelf: "flex-start" }} onClick={() => save([...cur, ""])}>+ Add another</button>
      ) : <div className="hint">Up to 6.</div>}
      <div className="hint">Untick any that aren’t included. Take them all off to leave the “Everything Covered” list out.</div>
    </div>
  );
}

// One shared list of branded ads for both pickers: the last saved list shows straight away,
// then a fresh one from the Drive folder replaces it.
const adsStore = { state: { loading: true, ads: [], pending: 0, error: "" }, subs: new Set(), started: false };
function adsSet(next) { adsStore.state = { ...adsStore.state, ...next }; adsStore.subs.forEach((fn) => fn(adsStore.state)); }
function adsLoad() {
  if (adsStore.started) return;
  adsStore.started = true;
  fetch("/api/proposals/ads?cached=1", { cache: "no-store" }).then((r) => r.json().then((j) => {
    if (r.ok && j.ads && j.ads.length && !adsStore.fresh) adsSet({ loading: false, ads: j.ads, refreshing: true });
  })).catch(() => {});
  async function fresh(tries = 0) {
    try {
      const r = await fetch("/api/proposals/ads", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      adsStore.fresh = true;
      adsSet({ loading: false, ads: j.ads || [], pending: j.pending || 0, error: "", refreshing: !!j.pending });
      // Some ads have no ready preview yet: make them in the background, then show them.
      if (j.cold && !adsStore.warming) {
        adsStore.warming = true;
        fetch("/api/proposals/ads?warm=1", { cache: "no-store" }).then((r) => r.json()).then(async (w) => {
          const c = await fetch("/api/proposals/ads?cached=1", { cache: "no-store" }).then((r) => r.json());
          if (c.ads && c.ads.length) adsSet({ ads: c.ads });
          adsStore.warming = false;
          if (w && w.left) fresh(tries + 1);
        }).catch(() => { adsStore.warming = false; });
      }
      // New ads are read in batches; keep going until every one has a label.
      if (j.pending && tries < 20) fresh(tries + 1);
    } catch (e) {
      adsSet({ loading: false, refreshing: false, error: adsStore.state.ads.length ? "" : e.message || "Couldn't load the branded ads." });
    }
  }
  fresh();
}
function useAds() {
  const [st, setSt] = useState(adsStore.state);
  useEffect(() => { adsStore.subs.add(setSt); adsLoad(); setSt(adsStore.state); return () => { adsStore.subs.delete(setSt); }; }, []);
  return st;
}
const thumbUrl = (a) => a.thumb || `/api/proposals/ads/thumb?id=${encodeURIComponent(a.id)}&u=${encodeURIComponent(a.updated || "")}`;

// The list of consultants, plus whoever is already chosen on an older proposal.
const withCurrent = (list, cur) => (cur && !list.includes(cur) ? [...list, cur] : list);

function BrandedAdPicker({ p, set, setPage, second }) {
  const F = second ? { id: "brandedAdId2", ad: "brandedAd2", fit: "brandedFit2" } : { id: "brandedAdId", ad: "brandedAd", fit: "brandedFit" };
  const state = useAds();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [openList, setOpenList] = useState(!second);

  async function choose(id) {
    setMsg("");
    if (!id) { set(F.id, ""); set(F.ad, ""); setPage("branded"); return; }
    const ad = state.ads.find((a) => a.id === id);
    // Only the full-size copy is ever saved (the small preview would look blurry in the PDF).
    setPage("branded");
    setBusy(id);
    try {
      const r = await fetch("/api/proposals/ads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, updated: ad && ad.updated }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      set(F.id, id);
      set(F.ad, j.url);
    } catch (e) { setMsg(e.message || "Couldn't fetch that ad."); } finally { setBusy((b) => (b === id ? "" : b)); }
  }

  const shown = state.ads;
  const chosen = state.ads.find((a) => a.id === p[F.id]);
  return (
    <div className="row">
      <label className="label"><span>{second ? "Second tile: a static branded ad instead of the animation (optional)" : "Branded ad for the first tile"}</span></label>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span className="hint" style={{ margin: 0 }}>{chosen ? <>Chosen: <b>{chosen.label}</b></> : second ? "None – the animated example shows." : "None – our standard example shows."}</span>
        {p[F.id] ? <button type="button" className="link muted" onClick={() => choose("")}>Remove</button> : null}
        <button type="button" className="link" onClick={() => setOpenList(!openList)}>{openList ? "Hide the ads" : "Browse the ads"}</button>
      </div>
      {openList ? (
        <>
          <div className="ad-grid" style={{ marginTop: 8 }}>
            {state.loading && !state.ads.length ? <div className="hint">Loading our branded ads…</div> : null}
            {shown.map((a) => (
              <button key={a.id} type="button" className={"ad-tile" + (a.id === p[F.id] ? " on" : "")} onClick={() => choose(a.id)} title={a.label}>
                {/* Only ready previews are shown, so browsing never waits on Google Drive. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {a.thumb ? <img src={a.thumb} alt="" loading="lazy" decoding="async" /> : <div className="ad-ph">Preview on its way</div>}
                <span>{a.label}</span>
                {busy === a.id ? <em>Loading…</em> : null}
              </button>
            ))}
            {!state.loading && !shown.length ? <div className="hint">No ads found.</div> : null}
          </div>
        </>
      ) : null}
      <div className="hint">
        {state.error ? <span className="warn">{state.error}</span>
          : state.pending ? `Reading ${state.pending} new ad${state.pending === 1 ? "" : "s"} to label them. Some may show a file name for a minute.`
          : second ? "Choosing an ad here replaces the animation in the middle tile and takes away the “View Media” link under it."
          : `${state.ads.length} ads from the Drive folder${state.refreshing ? " (checking for new ones…)" : ""}. Click one to use it.`}
        {msg ? <> <span className="warn">{msg}</span></> : null}
      </div>
      {p[F.ad] ? (
        <div style={{ marginTop: 12 }}>
          <div className="label"><span>How it sits in the tile</span></div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
            {[["fill", "Fill – centred"], ["top", "Fill – keep the top"], ["bottom", "Fill – keep the bottom"], ["whole", "Show the whole ad"]].map(([v, l]) => (
              <button key={v} type="button" className={"btn btn-small " + ((p[F.fit] || "fill") === v ? "btn-primary" : "btn-ghost")}
                onClick={() => { set(F.fit, v); setPage("branded"); }}>{l}</button>
            ))}
          </div>
          <div className="hint">If anything is cut off, try “keep the top”, “keep the bottom” or “Show the whole ad”.</div>
        </div>
      ) : null}
    </div>
  );
}

// Which preview page each photo space is on.
const slotPage = (key) => ({ photoTitle: "title", photoUnderstanding: "understanding", photoAbout: "about", photoRole: "role", photoApproach: "approach", photoTerms: "terms" })[key] || "title";

// Back office only: swap pictures that consultants can't change.
const BO_GROUPS = [
  { title: "Candidate Packs page", page: "candidate", slots: [
    { field: "candidatePack", pk: "cp.back", key: "back", w: 594, h: 334, label: "Back screen (top left, tilted)", hint: "Landscape 16:9, e.g. 1920 × 1080.", ratio: "16 / 9" },
    { field: "candidatePack", pk: "cp.front", key: "front", w: 594, h: 334, label: "Front screen (middle, tilted)", hint: "Landscape 16:9, e.g. 1920 × 1080.", ratio: "16 / 9" },
    { field: "candidatePack", pk: "cp.ipad", key: "ipad", w: 490, h: 656, label: "iPad screen", hint: "Portrait about 3:4, e.g. 1470 × 1968. Shown from the top.", ratio: "490 / 656", top: true },
  ] },
  { title: "Search Process page", page: "search", slots: [
    { field: "boPhotos", pk: "bo.search", key: "search", w: 1920, h: 340, label: "Banner", hint: "Wide, at least 1920 × 340. The title is added on top.", ratio: "1920 / 340" },
  ] },
  { title: "Next Steps page", page: "next", slots: [
    { field: "boPhotos", pk: "bo.next", key: "next", w: 993, h: 520, label: "Bottom-left photo", hint: "Landscape, at least 993 × 520.", ratio: "993 / 520" },
  ] },
  { title: "Appendices page", page: "appendices", slots: [
    { field: "boPhotos", pk: "bo.appendix", key: "appendix", w: 912, h: 980, label: "Right circle photo", hint: "Portrait-ish, at least 912 × 980.", ratio: "912 / 980", circle: "right" },
  ] },
  { title: "End page", page: "end", slots: [
    { field: "boPhotos", pk: "bo.end", key: "end", w: 1024, h: 864, label: "Left circle photo", hint: "At least 1024 × 864.", ratio: "1024 / 864", circle: "left" },
  ] },
];

function CandidatePictures({ p, set, setP, setPage }) {
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  async function upload(slot, page, file) {
    if (!file) return;
    const id = slot.field + slot.key;
    setBusy(id); setMsg("");
    try {
      const dataUrl = await readImage(file, 2400);
      const r = await fetch("/api/proposals/image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setP((cur) => ({ ...cur, [slot.field]: { ...(cur[slot.field] || {}), [slot.key]: j.url }, photoPos: { ...(cur.photoPos || {}), [slot.pk]: undefined } }));
      setPage(page);
      setMsg("Picture added. Press Save changes to keep it.");
    } catch (e) { setMsg(e.message || "Couldn't upload that picture."); } finally { setBusy(""); }
  }
  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>Swap pictures that consultants can’t change. Anything left alone keeps the standard picture. Consultants don’t see this section.</p>
      {BO_GROUPS.filter((g) => g.page !== "appendices" || p.appendicesOn).map((g) => (
        <div key={g.title} style={{ marginBottom: 18 }}>
          <h4 className="group-title" style={{ fontSize: 15, marginTop: 6 }}>
            {g.title} <button type="button" className="link" style={{ fontWeight: 400, marginLeft: 6 }} onClick={() => setPage(g.page)}>Show page</button>
          </h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14 }}>
            {g.slots.map((s) => {
              const cur = (p[s.field] || {})[s.key];
              const id = s.field + s.key;
              return (
                <div key={id}>
                  <div className="label"><span>{s.label}</span></div>
                  {!cur ? (
                    <div style={{ aspectRatio: s.ratio, maxHeight: 200, background: "#eee", borderRadius: s.circle ? "50%" : 8, overflow: "hidden", border: "1px solid #ddd", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span className="hint">Standard picture</span>
                    </div>
                  ) : null}
                  {cur ? (
                    <PhotoFramer src={cur} slot={{ w: s.w, h: s.h }} pos={(p.photoPos || {})[s.pk] || (s.top ? { x: 50, y: 0 } : undefined)}
                      onChange={(pos) => { setP((c) => ({ ...c, photoPos: { ...(c.photoPos || {}), [s.pk]: pos } })); setPage(g.page); }} />
                  ) : null}
                  <div className="hint">{s.hint}</div>
                  <div className="actions" style={{ marginTop: 6 }}>
                    <label className="btn btn-ghost btn-small" style={{ cursor: "pointer" }}>
                      {busy === id ? "Uploading…" : "Upload picture"}
                      <input type="file" accept="image/*" style={{ display: "none" }} disabled={!!busy} onChange={(e) => { upload(s, g.page, e.target.files && e.target.files[0]); e.target.value = ""; }} />
                    </label>
                    {cur ? <button type="button" className="link" onClick={() => { setP((c) => ({ ...c, [s.field]: { ...(c[s.field] || {}), [s.key]: "" }, photoPos: { ...(c.photoPos || {}), [s.pk]: undefined } })); setPage(g.page); }}>Back to standard</button> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {msg ? <div className="hint" style={{ marginTop: 8 }}>{msg}</div> : null}
    </>
  );
}

// ---- Back office: add extra pages ------------------------------------------------
// Pick how many, choose a page style for each, edit every word and picture on it, and choose
// where it goes. Page numbers and the Contents page update themselves.
function ExtraPages({ p, setP, setPage }) {
  const hidden = new Set(p.hiddenPages || []);
  const STANDARD = [
    ["title", "Title"], ["contents", "Contents"], ["understanding", "Our Understanding"], ["about", "About"], ["role", "Role Profile"],
    ["approach", "Our Approach"], ["branded", "Branded Campaigns"], ["candidate", "Candidate Packs"], ["search", "Search Process"],
    ["credentials", "Your Specialist(s)"], ["terms", "Terms & Fees"], ["next", "Next Steps"], ["appendices", "Appendices"], ["end", "End"],
  ].filter(([k]) => k !== "branded" || !p.nda).filter(([k]) => k !== "appendices" || p.appendicesOn);
  function toggleStd(k, keep) {
    setP((cur) => {
      const h = new Set(cur.hiddenPages || []);
      if (keep) h.delete(k); else h.add(k);
      return { ...cur, hiddenPages: [...h] };
    });
    if (keep) setPage(k);
  }
  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>Untick a page to remove it from this proposal. Page numbers and the Contents page update automatically. Tick it again to put it back. Added pages are in “Add more pages”.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "4px 16px" }}>
        {STANDARD.map(([k, label]) => (
          <label key={k} className="check" style={{ opacity: hidden.has(k) ? 0.55 : 1 }}>
            <input type="checkbox" checked={!hidden.has(k)} onChange={(ev) => toggleStd(k, ev.target.checked)} />
            {label}{hidden.has(k) ? " (removed)" : ""}
          </label>
        ))}
      </div>
    </>
  );
}

// Back office: change the fixed wording on this proposal's standard pages. Each box starts with the
// standard text; only changed boxes are kept, so anything left alone still follows the form
// (for example the fee or guarantee weeks). Clearing a box puts the standard text back.
const WORDING_PAGES = [["title", "Title page"], ["contents", "Contents"], ...SECTIONS.map((s) => [s.id, s.name]), ["end", "End page"]];
const BAKED = { branded: true, candidate: true };
function PageWording({ p, setP, setPage, pages }) {
  const [openKey, setOpenKey] = useState("");
  const all = p.pageText || {};
  const hidden = new Set(p.hiddenPages || []);
  function setField(key, k, nv, def) {
    setP((cur) => {
      const next = { ...(cur.pageText || {}) };
      const pg = { ...(next[key] || {}) };
      if (!String(nv).trim() || nv === def) delete pg[k]; else pg[k] = nv;
      if (Object.keys(pg).length) next[key] = pg; else delete next[key];
      return { ...cur, pageText: next };
    });
  }
  function reset(key) {
    if (!confirm("Put all the standard wording back on this page?")) return;
    setP((cur) => { const next = { ...(cur.pageText || {}) }; delete next[key]; return { ...cur, pageText: next }; });
  }
  const box = (key, f, def) => {
    const own = all[key] || {};
    const val = own[f.k] != null ? own[f.k] : def;
    const onChange = (nv) => {
      if (f.max && nv.length > f.max) { limitHit(f.label, f.max, nv.length); nv = nv.slice(0, f.max); }
      setField(key, f.k, nv, def);
    };
    const id = `w-${key}-${f.k}`;
    return (
      <div key={f.k} className="row">
        <label className="label" htmlFor={id}><span>{f.label}{own[f.k] != null ? " · changed" : ""}</span>{f.max ? <Count value={val} max={f.max} /> : null}</label>
        {f.kind === "text"
          ? <input id={id} className="input" value={val} placeholder={f.ph || ""} spellCheck lang="en-GB" onFocus={() => setPage(key)} onChange={(ev) => onChange(ev.target.value)} />
          : <textarea id={id} className="input" rows={f.kind === "lines" ? 4 : 3} value={val} placeholder={f.ph || ""} spellCheck lang="en-GB" onFocus={() => setPage(key)} onChange={(ev) => onChange(ev.target.value)} />}
      </div>
    );
  };
  return (
    <>
      <p className="hint" style={{ marginTop: 0 }}>Change any of the standard wording on this proposal’s pages. Each box starts with the standard text. Clear a box (or press <b>Reset page</b>) to go back to the standard wording. The client’s details, role, consultants and so on stay in the sections above. Press <b>Save changes</b> to keep it.</p>
      {WORDING_PAGES.map(([key, label]) => {
        const sec = SECTIONS.find((s) => s.id === key);
        const pageNo = pages.findIndex((pg) => pg.key === key) + 1;
        const changed = Object.keys(all[key] || {}).length;
        const isOpen = openKey === key;
        const fields = BAKED[key] ? [] : wordingFields(key, p);
        return (
          <div key={key} className="panel" style={{ padding: 14, marginTop: 10, opacity: hidden.has(key) ? 0.6 : 1 }}>
            <div className="row" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 0 }}>
              <button type="button" className="link" style={{ fontWeight: 700, textAlign: "left" }} onClick={() => { setOpenKey(isOpen ? "" : key); if (pageNo > 0) setPage(key); }}>
                {isOpen ? "–" : "+"} {label}{pageNo > 0 ? ` · page ${pageNo}` : " (removed)"}{changed ? ` · ${changed} change${changed === 1 ? "" : "s"}` : ""}
              </button>
              {changed ? <button type="button" className="link muted" onClick={() => reset(key)}>Reset page</button> : null}
            </div>
            {isOpen ? (
              <div style={{ marginTop: 12 }}>
                {sec ? (
                  <>
                    {box(key, { k: "__name", label: "Name on the Contents page and footer", kind: "text", max: 40 }, sec.name)}
                    {box(key, { k: "__desc", label: "Line under it on the Contents page", kind: "area", max: 120, ph: key === "appendices" ? "Standard: lists the appendices" : "" }, sec.desc)}
                  </>
                ) : null}
                {fields.map((f) => box(key, f, String(f.def(p) ?? "")))}
                {key === "search" ? <div className="hint">Changing the heading or the line under it redraws the banner, using the Our Approach photo unless a banner picture is uploaded in Back-office pictures.</div> : null}
                {key === "terms" ? <div className="hint">If you change a bottom box’s text, it no longer follows the guarantee weeks or payment days above, and the bold part becomes normal text.</div> : null}
                {BAKED[key] ? <div className="hint">The rest of the wording on this page is part of the page design picture, so only its name can be changed here.</div> : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
