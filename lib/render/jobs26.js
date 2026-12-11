// 2026 rebrand: the job advert designs from the Brand System Figma (dQpO0rDkzxM9bmGr0aDWqR,
// page "Social Designs" → "Job Adverts"). Google Sans Flex ("GSF"), green #BAE400, the dark
// textures exported from the Figma (public/designs/rb26/), photo on top, text on the texture.
//   Single page 1/2/3 (303:237, 303:264, 303:289): the LinkedIn job ad, three textures.
//   Client 2 pages (378:651, 378:884): cover + The Ideal Candidate.
//   Client 4 pages (378:715, 378:758, 378:819, 378:732): cover, About the role, Package, contact.
const G = "#BAE400";
const INK = "#161616";
const FULL = { position: "absolute", top: 0, left: 0, width: 1080, height: 1350 };
const clean = (s) => String(s || "").trim();
export const lines26 = (s) => String(s || "").split(/\r?\n/).map((l) => l.trim().replace(/^[-•]\s*/, "")).filter(Boolean);

// Title with the green full stop. Words wrap; the stop stays on the last word.
export function Title({ text, size, lh = 1.2, color = "#ffffff" }) {
  const t = clean(text).replace(/\.+$/, "");
  const words = t.split(/\s+/);
  const last = words.pop() || "";
  const stop = !/[!?]$/.test(t); // "Candidates of The Week!" keeps its own ending
  return (
    <div style={{ display: "flex", flexWrap: "wrap", color, fontFamily: "GSF Display", fontSize: size, fontWeight: 500, lineHeight: lh, letterSpacing: `${-size * 0.01}px` }}>
      {words.map((w, i) => <span key={i} style={{ marginRight: "0.22em" }}>{w}</span>)}
      <span style={{ display: "flex" }}>{last}{stop ? <span style={{ color: G, marginLeft: -size * 0.02 }}>.</span> : null}</span>
    </div>
  );
}

// Bigger for short titles, as in the Figma (100px for a two-line title, 85px for longer ones).
const titleSize = (t, big = 100) => {
  const n = clean(t).length;
  return n <= 26 ? big : n <= 40 ? Math.round(big * 0.85) : Math.round(big * 0.72);
};

export const Pill = ({ text }) => (
  <div style={{ display: "flex", alignItems: "center", height: 74, padding: "0 30px", borderRadius: 40, background: G, color: INK,
    fontSize: 25, fontWeight: 500, lineHeight: 1.25, textTransform: "uppercase", whiteSpace: "nowrap" }}>{text}</div>
);

const info = (v) => [v.salaryText, v.contract, v.location].map(clean).filter(Boolean).join(" | ");

// The photo with the Figma's light wash (20% black, darker towards the bottom).
// pos is where the photo sits in the band ({x, y} in %, 50/50 = centred, plus the photo's own
// w and h), set by dragging it in the editor. next/og ignores objectPosition, so the photo is
// sized to cover the band and shifted by hand.
export function TopPhoto({ photo, h, pos }) {
  let img = null;
  if (photo && pos && pos.w && pos.h) {
    const k = Math.max(1080 / pos.w, h / pos.h);
    const dw = Math.round(pos.w * k), dh = Math.round(pos.h * k);
    const left = -Math.round(((dw - 1080) * pos.x) / 100), top = -Math.round(((dh - h) * pos.y) / 100);
    img = <img src={photo} width={dw} height={dh} style={{ position: "absolute", left, top, width: dw, height: dh }} />;
  } else if (photo) {
    img = <img src={photo} width={1080} height={h} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: h, objectFit: "cover" }} />;
  }
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: h, display: "flex", overflow: "hidden" }}>
      {img}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: h, background: "rgba(0,0,0,0.2)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: h, backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.2) 100%)" }} />
    </div>
  );
}

// A full-page photo with the darker wash used behind slide text.
export function DarkPhoto({ photo }) {
  return (
    <div style={{ ...FULL, display: "flex", background: "#ebebeb" }}>
      {photo ? <img src={photo} width={1080} height={1350} style={{ ...FULL, objectFit: "cover", opacity: 0.9 }} /> : null}
      <div style={{ ...FULL, background: "rgba(0,0,0,0.55)" }} />
      <div style={{ ...FULL, backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.35) 100%)" }} />
    </div>
  );
}

// Logo, then the progress bar and "Slide n/N" with an arrow on every slide but the last.
export function Progress({ a, index, slides, light }) {
  const last = index === slides - 1;
  const ink = light ? INK : "#ffffff";
  return (
    <div style={{ position: "absolute", left: 100, top: 1108, width: 898, display: "flex", flexDirection: "column" }}>
      <img src={a.asset(light ? "rb26/logo-dark.svg" : "rb26/logo.svg")} width={338} height={71} />
      <div style={{ display: "flex", marginTop: 30, width: 898, height: 4, borderRadius: 5, background: ink, overflow: "hidden" }}>
        <div style={{ width: Math.round((898 * (index + 1)) / slides), height: 4, background: G }} />
      </div>
      <div style={{ display: "flex", alignItems: "center", marginTop: 15 }}>
        <span style={{ color: ink, fontSize: 24, fontWeight: 400, lineHeight: 1.5, letterSpacing: "2.4px" }}>Slide {index + 1}/{slides}</span>
        {!last ? <img src={a.asset(light ? "rb26/arrow-dark.svg" : "rb26/arrow.svg")} width={38} height={18} style={{ marginLeft: 15 }} /> : null}
      </div>
    </div>
  );
}

// The pill, title and salary/location line, starting at `top` (the pill sits on the photo's edge).
function JobText({ v, top, size, pill, line: lineIn, color = "#ffffff", fallback = "Job Title" }) {
  const division = pill !== undefined ? clean(pill) : clean(v.division);
  const title = clean(v.title) || fallback;
  const line = lineIn !== undefined ? clean(lineIn) : info(v);
  return (
    <div style={{ position: "absolute", left: 100, top, width: 880, display: "flex", flexDirection: "column" }}>
      {division ? <div style={{ display: "flex" }}><Pill text={division} /></div> : <div style={{ display: "flex", height: 74 }} />}
      <div style={{ display: "flex", marginTop: 51 }}><Title text={title} size={size || titleSize(title)} color={color} /></div>
      {line ? <div style={{ display: "flex", marginTop: 20, color, fontFamily: "GSF Mid", fontSize: 35, fontWeight: 500, lineHeight: 1.25 }}>{line}</div> : null}
    </div>
  );
}

// ---- LinkedIn job ad (one page) ------------------------------------------------------
export const JOB_STYLES = { grey: "tex-a", "green line": "tex-b", dark: "tex-c" };
export function JobAd26({ v, photo, a }) {
  const tex = JOB_STYLES[clean(v.variant).toLowerCase()] || "tex-a";
  const title = clean(v.title) || "Job Title";
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: INK }}>
      <TopPhoto photo={photo} h={647} pos={a.pos} />
      <img src={a.asset(`rb26/${tex}.jpg`)} width={1080} height={703} style={{ position: "absolute", left: 0, top: 647, width: 1080, height: 703 }} />
      <JobText v={v} top={610} size={titleSize(title, 100) === 100 ? 100 : 85} />
      <AdFooter a={a} />
    </div>
  );
}

// Logo and web address along the bottom of a one-page ad.
function AdFooter({ a, light }) {
  return (
    <div style={{ position: "absolute", left: 113, top: 1169, width: 854, height: 81, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <img src={a.asset(light ? "rb26/logo-dark.svg" : "rb26/logo.svg")} width={390} height={81} />
      <div style={{ display: "flex", alignItems: "center" }}>
        <img src={a.asset("rb26/mouse.svg")} width={30} height={31} style={{ marginRight: 10 }} />
        <span style={{ color: light ? INK : "#ffffff", fontSize: 25, fontWeight: 500, letterSpacing: "-1.25px" }}>www.elevationrg.com</span>
      </div>
    </div>
  );
}

// ---- Candidate adverts (591:2264): photo on top, light texture, dark text ----------------
const candPill = (v, fallback) => (v.pill === undefined || v.pill === null ? fallback : clean(v.pill));
export function CandidateAd26({ v, photo, a, slides = 1 }) {
  const title = clean(v.title) || "Candidate Job Title";
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: "#ebebeb" }}>
      <TopPhoto photo={photo} h={647} pos={a.pos} />
      <img src={a.asset("rb26/tex-light.jpg")} width={1080} height={703} style={{ position: "absolute", left: 0, top: 647, width: 1080, height: 703 }} />
      <JobText v={v} top={610} size={title.length <= 30 ? 100 : titleSize(title)} pill={candPill(v, "Brand New Candidate")} line={v.details} color={INK} fallback="Candidate Job Title" />
      {slides > 1 ? <Progress a={a} index={0} slides={slides} light /> : <AdFooter a={a} light />}
    </div>
  );
}

// "About the Candidate." with points on a darkened photo (and the consultant, if one is chosen).
export function AboutCandidate26({ v, photo, headshot, a, index, slides }) {
  const items = lines26(v.about).slice(0, 6);
  const size = bodySize(items.join(" ").length);
  const name = clean(v.consultant);
  const phone = clean(v.phone);
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF" }}>
      <DarkPhoto photo={photo} />
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: 1350, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Title text="About the Candidate" size={80} />
        <div style={{ display: "flex", flexDirection: "column", marginTop: 50 }}>
          {items.map((t, i) => <Point key={i} text={t} size={size} first={i === 0} a={a} gap={items.length > 4 ? 30 : 50} />)}
        </div>
        {name || phone ? (
          <div style={{ display: "flex", alignItems: "center", marginTop: 60 }}>
            {headshot ? <img src={headshot} width={110} height={110} style={{ width: 110, height: 110, borderRadius: 55, objectFit: "cover", marginRight: 25 }} /> : null}
            <img src={a.asset("rb26/phone.svg")} width={39} height={39} style={{ marginRight: 20 }} />
            <div style={{ display: "flex", color: "#ffffff", fontFamily: "GSF Mid", fontSize: 32, fontWeight: 500, lineHeight: 1.25 }}>
              {[name, phone].filter(Boolean).join(" | ")}
            </div>
          </div>
        ) : null}
      </div>
      <Progress a={a} index={index} slides={slides} />
    </div>
  );
}

// ---- Cover of the 2- and 4-page job ads -------------------------------------------------
export function JobCover26({ v, photo, a, slides }) {
  const two = slides === 2;
  const photoH = two ? 556 : 647;
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: INK }}>
      <TopPhoto photo={photo} h={647} pos={a.pos} />
      <img src={a.asset(two ? "rb26/tex-cover.jpg" : "rb26/tex-b.jpg")} width={1080} height={1350 - photoH}
        style={{ position: "absolute", left: 0, top: photoH, width: 1080, height: 1350 - photoH, objectFit: "cover", objectPosition: "top" }} />
      <JobText v={v} top={photoH - 35} />
      <Progress a={a} index={0} slides={slides} />
    </div>
  );
}

// Text sized to fit the space above the logo.
const bodySize = (chars) => (chars > 420 ? 28 : chars > 300 ? 31 : 35);

// ---- About the role / Package: heading and a paragraph (or points, one per line) ---------
export function JobText26({ heading, body, photo, a, index, slides }) {
  const items = lines26(body).slice(0, 8);
  const size = bodySize(items.join(" ").length);
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF" }}>
      <DarkPhoto photo={photo} />
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: 1350, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Title text={heading} size={100} />
        <div style={{ display: "flex", flexDirection: "column", marginTop: 35 }}>
          {items.length > 1
            ? items.map((t, i) => <Point key={i} text={t} size={size} first={i === 0} a={a} gap={30} />)
            : <div style={{ display: "flex", color: "#ffffff", fontFamily: "GSF Mid", fontSize: size, fontWeight: 500, lineHeight: 1.25 }}>{items[0] || ""}</div>}
        </div>
      </div>
      <Progress a={a} index={index} slides={slides} />
    </div>
  );
}

export function Point({ text, size, first, a, gap = 50, color = "#ffffff" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginTop: first ? 0 : gap }}>
      <img src={a.asset("rb26/dot.svg")} width={20} height={20} style={{ marginRight: 20, flexShrink: 0 }} />
      <div style={{ display: "flex", flex: 1, color, fontFamily: "GSF Mid", fontSize: size, fontWeight: 500, lineHeight: 1.25 }}>{text}</div>
    </div>
  );
}

// ---- The Ideal Candidate: heading and points ----------------------------------------------
export function Ideal26({ v, photo, a, index, slides }) {
  const items = lines26(v.ideal).slice(0, 6);
  const size = bodySize(items.join(" ").length);
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF" }}>
      <DarkPhoto photo={photo} />
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: 1350, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Title text="The Ideal Candidate" size={80} />
        <div style={{ display: "flex", flexDirection: "column", marginTop: 50 }}>
          {items.map((t, i) => <Point key={i} text={t} size={size} first={i === 0} a={a} gap={items.length > 4 ? 30 : 50} />)}
        </div>
      </div>
      <Progress a={a} index={index} slides={slides} />
    </div>
  );
}

// ---- Interested in the role? + the consultant ---------------------------------------------
export function Contact26({ v, headshot, a, index, slides }) {
  const q = clean(v.question) || "Interested in the role?";
  const [first, ...rest] = q.split(/\s+/);
  const size = q.length > 40 ? 85 : q.length > 26 ? 100 : 125;
  const name = clean(v.consultant);
  const phone = clean(v.phone);
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: INK }}>
      <img src={a.asset("rb26/tex-full.jpg")} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: 1350, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {/* As in the Figma: the first word in green on its own line, the rest in white below. */}
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "GSF Display", fontSize: size, fontWeight: 500, lineHeight: 1.2, letterSpacing: `${-size * 0.01}px` }}>
          <div style={{ display: "flex", color: G }}>{first}</div>
          {rest.length ? <div style={{ display: "flex", flexWrap: "wrap", color: "#ffffff" }}>{rest.map((w, i) => <span key={i} style={{ marginRight: "0.25em" }}>{w}</span>)}</div> : null}
        </div>
        {name || phone ? (
          <div style={{ display: "flex", alignItems: "center", marginTop: 50 }}>
            {headshot ? <img src={headshot} width={137} height={137} style={{ width: 137, height: 137, borderRadius: 69, objectFit: "cover", marginRight: 30 }} /> : null}
            <img src={a.asset("rb26/phone.svg")} width={39} height={39} style={{ marginRight: 20 }} />
            <div style={{ display: "flex", color: "#ffffff", fontFamily: "GSF Mid", fontSize: 36, lineHeight: 1.25 }}>
              {name ? <span style={{ fontWeight: 500 }}>{name}</span> : null}
              {name && phone ? <span style={{ fontWeight: 500, margin: "0 12px" }}>|</span> : null}
              {phone ? <span style={{ fontWeight: 500 }}>{phone}</span> : null}
            </div>
          </div>
        ) : null}
      </div>
      <Progress a={a} index={index} slides={slides} />
    </div>
  );
}
