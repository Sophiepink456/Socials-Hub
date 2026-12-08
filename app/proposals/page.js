import ProposalEditor from "./ProposalEditor";
import HoverPreview from "../HoverPreview";
import { PROPOSAL_PAGES, PACK_PAGES } from "../../lib/previewPages";
import { MarketingAccess } from "./kit";

export const metadata = { title: "Proposals, Candidate Packs & Pitches · Marketing Hub" };

// Choose what to make. Older draft links (/proposals?draft=…) still open the proposal form.
export default function ProposalsPage({ searchParams }) {
  if (searchParams && searchParams.draft) {
    return (
      <main className="wrap wrap-wide">
        <a href="/proposals" className="back">← Proposals, Candidate Packs & Pitches</a>
        <h1 className="h1">Recruitment Proposal<span className="g">.</span></h1>
        <p className="lede">Fill in each section and the proposal builds alongside. Boxes stop at their limit so everything fits the design.</p>
        <ProposalEditor />
      </main>
    );
  }
  const cards = [
    { href: "/proposals/new", title: "Proposal", pages: PROPOSAL_PAGES, tag: "Start a proposal", blurb: "The client proposal: our understanding, approach, search process, terms and fees." },
    { href: "/proposals/candidate-pack", title: "Candidate Pack", pages: PACK_PAGES, tag: "Start a candidate pack", blurb: "The pack for candidates: about the client, the role, what's on offer and next steps." },
    { href: null, title: "Pitch", tag: "Coming soon", blurb: "Pitch decks for new business meetings." },
  ];
  return (
    <main className="wrap">
      <a href="/marketing" className="back">← Marketing Hub</a>
      <h1 className="h1">Proposals, Candidate Packs & Pitches<span className="g">.</span></h1>
      <p className="lede">What would you like to put together?</p>
      <MarketingAccess />
      <div className="tools" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        {cards.map((c) => (c.href ? (
          <a key={c.href} href={c.href} className="card">
            <h2 className="card-title">{c.title}</h2>
            <div className="tool-img">
              <HoverPreview images={c.pages} />
              <span className="tool-tag live">{c.tag}</span>
            </div>
            <div className="card-meta">{c.blurb}</div>
          </a>
        ) : (
          <div key={c.title} className="card card-soon" aria-disabled="true">
            <h2 className="card-title">{c.title}</h2>
            <div className="tool-img soon-light">
              <svg viewBox="0 0 48 48" width="64" height="64" fill="none" stroke="#9a9a9a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="6" y="9" width="36" height="24" rx="2.5" /><path d="M24 33v6M17 41h14M13 27l7-7 5 4 9-9" />
              </svg>
              <span className="tool-tag">{c.tag}</span>
            </div>
            <div className="card-meta">{c.blurb}</div>
          </div>
        )))}
      </div>
    </main>
  );
}
