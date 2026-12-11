import { DESIGNS } from "../../lib/designs";
import HoverPreview from "../HoverPreview";
import { ElevationLogo } from "../Wordmarks";
import { PROPOSAL_PAGES, PACK_PAGES } from "../../lib/previewPages";

// Tools shown above the social designs. `href: null` means it's coming soon:
// the tile is shown with a placeholder preview but isn't clickable yet.
const TOOLS = [
  {
    id: "proposals",
    title: "Proposals, Candidate Packs & Pitches",
    blurb: "Client proposals, candidate packs and (coming soon) pitches, ready to send.",
    href: "/proposals",
    cta: "Start a proposal or pack",
    icon: "doc",
    preview: [PROPOSAL_PAGES[0], PACK_PAGES[0]],
  },
  {
    id: "letterhead",
    title: "Powered by Elevation",
    blurb: "Upload a Word doc or PDF and get it back on the Elevation letterhead.",
    href: "/letterhead",
    cta: "Upload a document",
    image: "/letterhead/tile.jpg",
  },
  {
    id: "standard-letterhead",
    title: "Standard Letterheads",
    blurb: "Upload a Word doc or PDF and get it back on the Elevation Recruitment Group letterhead.",
    href: "/standard-letterhead",
    cta: "Upload a document",
    image: "/letterhead/tile-standard.jpg?v=2026",
  },
  {
    id: "request",
    title: "Marketing Request Form",
    blurb: "Ask the marketing team for something new. It goes straight onto their monday.com board.",
    href: "/request",
    cta: "Make a request",
    icon: "form",
  },
  {
    id: "content",
    title: "Content Portal",
    blurb: "Our shared marketing content, in Google Drive.",
    href: "https://drive.google.com/drive/folders/1mYJ6Nixmu8soKt-tno6B7CiWPBDqioeX?usp=drive_link",
    icon: "folder",
    external: true,
  },
  {
    id: "slt",
    title: "SLT",
    blurb: "Confidential documents for the senior leadership team. Password protected.",
    href: "/slt",
    cta: "Open (password needed)",
    icon: "lock",
  },
];

const ICONS = {
  doc: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M13 5h15l10 10v26a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
      <path d="M28 5v10h10M17 24h14M17 30h14M17 36h9" />
    </svg>
  ),
  form: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="9" y="6" width="30" height="37" rx="3" />
      <path d="M18 6v-1h12v1M15 17h4M23 17h10M15 26h4M23 26h10M15 35h4M23 35h10" />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M5 13a3 3 0 0 1 3-3h10l4 5h18a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V13Z" />
      <rect x="18" y="25" width="12" height="9" rx="1.5" />
      <path d="M20.5 25v-3a3.5 3.5 0 0 1 7 0v3" />
    </svg>
  ),
  folder: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M5 13a3 3 0 0 1 3-3h10l4 5h18a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V13Z" />
      <path d="M5 20h38" />
    </svg>
  ),
};

function ToolCard({ t }) {
  const inner = (
    <>
      <h2 className="card-title">{t.title}</h2>
      <div className={"tool-img" + (t.href ? "" : " soon")}>
        {t.preview ? (
          <HoverPreview images={t.preview} mode="swap" sizes="(max-width: 700px) 100vw, 440px" />
        ) : t.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.image} alt="" className="tool-photo" />
        ) : <div className="tool-icon">{ICONS[t.icon]}</div>}
        <span className={"tool-tag" + (t.href ? " live" : "")}>{t.href ? (t.external ? "Open in Google Drive ↗" : (t.cta || "Start")) : "Coming soon"}</span>
      </div>
      <div className="card-meta">{t.blurb}</div>
    </>
  );
  if (!t.href) return <div className="card card-soon" aria-disabled="true">{inner}</div>;
  return (
    <a href={t.href} className="card" {...(t.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {inner}
    </a>
  );
}

export const metadata = { title: "Marketing Hub · Elevation Hub" };

export default function Home() {
  return (
    <div className="eh eh-mkt">
      <header className="eh-top eh-top-sub">
        <a href="/" aria-label="Elevation Hub home"><ElevationLogo className="eh-logo" /></a>
        <a href="/api/logout" className="eh-pill">Sign out</a>
      </header>

      <main className="eh-main">
        <a href="/" className="eh-back">← Elevation Hub</a>
        <div className="mkt-head">
          <div>
            <h1 className="eh-title">Marketing Hub<span className="g">.</span></h1>
            <p className="eh-lede">Everything you need from marketing in one place.</p>
          </div>
          <a href="/saved" className="eh-pill mkt-saved">
            <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
              <path d="M5 13a3 3 0 0 1 3-3h10l4 5h18a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V13Z" /><path d="M5 20h38" />
            </svg>
            Saved Docs
          </a>
        </div>

        <div className="tools">
          {TOOLS.map((t) => <ToolCard key={t.id} t={t} />)}
        </div>

        <h2 className="mkt-section">Social Designs<span className="g">.</span></h2>
        <p className="eh-lede">Pick the post you want to make, fill in the details and download it ready for LinkedIn.</p>

        <div className="grid">
          {DESIGNS.filter((d) => !d.hidden).map((d) => (
            <a key={d.id} href={`/d/${d.id}`} className="card">
              <h2 className="card-title">{d.title}</h2>
              <div className="card-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/render/${d.id}?sample=1`} alt={`${d.title} example`} loading="lazy" />
              </div>
              <div className="card-meta">{d.slidesLabel || (d.slides === 1 ? "1 image" : `${d.slides} slides`)} · {d.blurb}</div>
            </a>
          ))}
        </div>

        <div className="pol-foot">
          <a href="/settings" className="pol-manage">Marketing Team Access</a>
        </div>
      </main>
    </div>
  );
}
