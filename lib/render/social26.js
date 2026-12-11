// 2026 rebrand: Role List (591:2515), Statement Graphic (591:2035) and Google Reviews
// (591:2034, 730:793) from the Brand System Figma. Full-page backgrounds are in public/designs/rb26/.
import { highlights } from "../text";
import { lines26 } from "./jobs26";

const G = "#BAE400";
const INK = "#161616";
const FULL = { position: "absolute", top: 0, left: 0, width: 1080, height: 1350 };
const clean = (s) => String(s || "").trim();
const pick = (v, map, fallback) => map[clean(v).toLowerCase()] || map[fallback];

// Text where *starred* words are green, with a green full stop unless it ends in ? or !.
export function Rich({ text, size, color, family = "GSF Display", weight = 500, lh = 1.2, dot = true }) {
  let t = clean(text);
  const ends = /[?!]$/.test(t.replace(/\*+$/, ""));
  t = t.replace(/\.+(\**)$/, "$1");
  const words = [];
  highlights(t).forEach((seg) => {
    seg.text.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { if (words.length) words[words.length - 1].space = true; return; }
      words.push({ w, green: seg.green, space: false });
    });
  });
  return (
    <div style={{ display: "flex", flexWrap: "wrap", color, fontFamily: family, fontSize: size, fontWeight: weight, lineHeight: lh, letterSpacing: `${-size * 0.01}px` }}>
      {words.map((x, i) => (
        <span key={i} style={{ display: "flex", color: x.green ? G : color, marginRight: i < words.length - 1 ? "0.22em" : 0 }}>
          {x.w}{i === words.length - 1 && dot && !ends ? <span style={{ color: G, marginLeft: -size * 0.02 }}>.</span> : null}
        </span>
      ))}
    </div>
  );
}

// Logo and web address along the bottom.
function Footer({ a, light }) {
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

const Pill = ({ text }) => (
  <div style={{ display: "flex", alignItems: "center", height: 74, padding: "0 30px", borderRadius: 40, background: G, color: INK,
    fontSize: 25, fontWeight: 500, lineHeight: 1.25, textTransform: "uppercase", whiteSpace: "nowrap" }}>{text}</div>
);

// ---- Role List: division pill, "Current Roles." and the roles (white or black) ----------------
export const ROLE_STYLES = { light: "page-light", white: "page-light", dark: "page-dark", black: "page-dark" };
export function RoleList26({ v, a }) {
  const style = clean(v.variant).toLowerCase();
  const light = !["dark", "black"].includes(style);
  const ink = light ? INK : "#ffffff";
  const roles = lines26(v.roles).slice(0, 10);
  // Same text size however many roles: the block starts at the Figma spot (top 525) and moves up
  // as roles are added, so it never runs into the footer (and never above the label).
  const size = 35, gap = 30;
  const lineCount = roles.reduce((n, r) => n + Math.max(1, Math.ceil(r.length / 44)), 0);
  const titleLines = Math.max(1, Math.ceil(clean(v.title || "Current Roles").replace(/\*/g, "").length / 16));
  const height = titleLines * 115 + 30 + lineCount * 44 + Math.max(0, roles.length - 1) * gap;
  const top = Math.max(230, Math.min(525, 1080 - height));
  const pill = clean(v.heading);
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: light ? "#ebebeb" : INK }}>
      <img src={a.asset(`rb26/${light ? "page-light" : "page-dark"}.jpg`)} width={1080} height={1350} style={FULL} />
      {pill ? <div style={{ position: "absolute", left: 100, top: 100, display: "flex" }}><Pill text={pill} /></div> : null}
      <div style={{ position: "absolute", left: 100, top, width: 880, display: "flex", flexDirection: "column" }}>
        <Rich text={clean(v.title) || "Current Roles"} size={96} color={ink} />
        <div style={{ display: "flex", flexDirection: "column", marginTop: 30 }}>
          {roles.map((r, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", marginTop: i ? gap : 0 }}>
              <img src={a.asset("rb26/dot.svg")} width={20} height={20} style={{ marginRight: 20, flexShrink: 0 }} />
              <div style={{ display: "flex", flex: 1, color: ink, fontFamily: "GSF Mid", fontSize: size, fontWeight: 500, lineHeight: 1.25 }}>{r}</div>
            </div>
          ))}
        </div>
      </div>
      <Footer a={a} light={light} />
    </div>
  );
}

// ---- Statement Graphic: big statement and a supporting line, four backgrounds ---------------
// Older saved designs used Green / Black / Grey; they map onto the nearest new style.
const STATEMENT_BG = { "green line": "st-black", green: "st-black", light: "page-light", grey: "page-dark", dark: "st-dark", black: "st-dark" };
export function Statement26({ v, a }) {
  const style = clean(v.variant).toLowerCase() || "green line";
  const bg = STATEMENT_BG[style] || "st-black";
  const light = bg === "page-light";
  const ink = light ? INK : "#ffffff";
  const text = clean(v.statement) || "*General Design* Template";
  const n = text.replace(/\*/g, "").length;
  const size = n <= 26 ? 125 : n <= 45 ? 105 : n <= 70 ? 88 : 72;
  const sub = clean(v.subline);
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: light ? "#ebebeb" : INK }}>
      <img src={a.asset(`rb26/${bg}.jpg`)} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 100, top: 100, width: 880, height: 800, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <Rich text={text} size={size} color={ink} />
        {sub ? <div style={{ display: "flex", marginTop: 30 }}><Rich text={sub} size={35} color={ink} family="GSF Mid" lh={1.25} /></div> : null}
      </div>
      <Footer a={a} light={light} />
    </div>
  );
}

// ---- Google Review: logo, quote marks and a glass card --------------------------------------
// Older saved designs used Green / Dark / Light.
const REVIEW_BG = { "green line": "st-black", green: "st-black", light: "page-light", speckled: "rv-speckle", grey: "rv-grey-1", dark: "rv-grey-1" };
export function Review26({ v, a, slide = 0, slides = 1 }) {
  const style = clean(v.variant).toLowerCase() || "green line";
  let bg = REVIEW_BG[style] || "st-black";
  if (slide === 1 && bg === "rv-grey-1") bg = "rv-grey-2";
  const light = bg === "page-light" || bg === "rv-speckle";
  const ink = light ? INK : "#ffffff";
  const second = slide === 1;
  const body = second ? clean(v.quote2) : clean(v.quote);
  const paras = body.split(/\n\s*\n|\r?\n/).map((p) => p.trim()).filter(Boolean);
  const headline = second ? "" : clean(v.headline);
  const name = second ? "" : clean(v.name);
  const chars = body.length + headline.length;
  const size = second ? (chars > 700 ? 28 : 30) : chars > 600 ? 26 : chars > 480 ? 29 : 32;
  const card = light
    ? { background: "rgba(255,255,255,0.45)", border: "1px solid rgba(255,255,255,0.8)", boxShadow: "0px 15px 22px rgba(0,0,0,0.25)" }
    : { background: "rgba(217,217,217,0.12)", border: "1px solid rgba(255,255,255,0.14)", boxShadow: "0px 15px 22px rgba(0,0,0,0.25)" };
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: light ? "#ebebeb" : INK }}>
      <img src={a.asset(`rb26/${bg}.jpg`)} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: slides > 1 ? 1180 : 1350, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        {!second ? <img src={a.asset(light ? "rb26/logo-dark.svg" : "rb26/logo.svg")} width={654} height={136} style={{ marginBottom: 30 }} /> : null}
        <div style={{ display: "flex", width: 880 }}><img src={a.asset("rb26/quote-open.svg")} width={74} height={55} /></div>
        <div style={{ display: "flex", flexDirection: "column", width: 880, marginTop: 30, padding: 50, borderRadius: 30, ...card }}>
          {!second ? (
            <div style={{ display: "flex", alignItems: "center", marginBottom: 30 }}>
              <img src={a.asset(light ? "rb26/google-light.svg" : "rb26/google.svg")} width={54} height={54} style={{ marginLeft: -4, marginRight: 11 }} />
              <span style={{ color: ink, fontSize: 24, fontWeight: 500, letterSpacing: "-1.2px", whiteSpace: "pre" }}>Google Review   |</span>
              <img src={a.asset("rb26/stars.svg")} width={235} height={32} style={{ marginLeft: 15 }} />
            </div>
          ) : null}
          {headline ? <div style={{ display: "flex", color: ink, fontFamily: "GSF Mid", fontSize: 40, fontWeight: 700, lineHeight: 1.25, marginBottom: 25 }}>{headline}</div> : null}
          {paras.map((p, i) => (
            <div key={i} style={{ display: "flex", color: ink, fontFamily: "GSF Mid", fontSize: size, fontWeight: 500, lineHeight: 1.25, marginTop: i ? 15 : 0 }}>{p}</div>
          ))}
          {name ? <div style={{ display: "flex", color: ink, fontSize: 28, fontStyle: "italic", fontWeight: 400, lineHeight: 1.25, marginTop: 40 }}>{name}</div> : null}
        </div>
        <div style={{ display: "flex", width: 880, justifyContent: "flex-end", marginTop: 30 }}>
          <img src={a.asset("rb26/quote-close.svg")} width={74} height={55} style={{ transform: "rotate(180deg)" }} />
        </div>
      </div>
      {slides > 1 ? (
        <div style={{ position: "absolute", left: 100, top: 1220, width: 880, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", width: 880, height: 4, borderRadius: 5, background: ink, overflow: "hidden" }}>
            <div style={{ width: Math.round((880 * (slide + 1)) / slides), height: 4, background: G }} />
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 15 }}>
            <span style={{ color: ink, fontSize: 24, fontWeight: 400, lineHeight: 1.5, letterSpacing: "2.4px" }}>Slide {slide + 1}/{slides}</span>
            {slide < slides - 1 ? <img src={a.asset(light ? "rb26/arrow-dark.svg" : "rb26/arrow.svg")} width={38} height={18} style={{ marginLeft: 15 }} /> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ---- Standard Ads (Figma "Automated Ads" 724:49): division label, job title and the details line
// on one of four brand backgrounds. No photo; only the text changes.
export const STANDARD_BG = { "green line": "st-black", light: "page-light", grey: "page-dark", dark: "st-dark" };
export function StandardAd26({ v, a }) {
  const style = clean(v.variant).toLowerCase() || "green line";
  const bg = STANDARD_BG[style] || "st-black";
  const light = bg === "page-light";
  const color = light ? INK : "#ffffff";
  const title = clean(v.title) || "Job Title";
  const size = title.length <= 26 ? 125 : title.length <= 36 ? 105 : 88;
  const info = [v.salaryText, v.contract, v.location].map(clean).filter(Boolean).join(" | ");
  return (
    <div style={{ position: "absolute", top: 0, left: 0, width: 1080, height: 1350, display: "flex", fontFamily: "GSF", background: light ? "#ebebeb" : INK }}>
      <img src={a.asset(`rb26/${bg}.jpg`)} width={1080} height={1350} style={{ position: "absolute", top: 0, left: 0, width: 1080, height: 1350 }} />
      {clean(v.division) ? <div style={{ position: "absolute", left: 100, top: 100, display: "flex" }}><Pill text={v.division} /></div> : null}
      <div style={{ position: "absolute", left: 100, top: 225, width: 880, height: 676, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <Rich text={title} size={size} color={color} />
      </div>
      {info || clean(v.extra) ? (
        <div style={{ position: "absolute", left: 100, top: 931, width: 880, display: "flex", flexDirection: "column", color, fontFamily: "GSF Mid", fontSize: 35, fontWeight: 500, lineHeight: 1.25 }}>
          {info ? <div style={{ display: "flex" }}>{info}</div> : null}
          {clean(v.extra) ? <div style={{ display: "flex", marginTop: info ? 14 : 0, fontSize: 30, fontWeight: 400, opacity: 0.85 }}>{clean(v.extra)}</div> : null}
        </div>
      ) : null}
      <Footer a={a} light={light} />
    </div>
  );
}
