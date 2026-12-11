// The "Promotional Targets" slides, each 1920 x 1080, laid out from the Figma
// (VMcfaFsDxK8MrMFMo7RSte, "Senior Business Manager Targets (Sarah) - Dec 26").
// Google Sans Flex (.pp.pp26), white header with the centred logo, dated footer.
// Text that runs long shrinks to fit its panel rather than spilling off the slide.
import { Fit, px } from "./Fit";
import { normaliseTargets, designById, photoUrl, photoPos } from "./targets";

const GREEN = "#93bf20";
const INK = "#161616";
const OFF = "#ebebeb";
const A = "/slt/targets/";
const Img = ({ src, style }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt="" className="abs" style={{ display: "block", ...style }} />
);
const has = (s) => String(s || "").trim() !== "";
const stripDot = (s) => String(s || "").trim().replace(/\.+$/, "");
const Dot = ({ children }) => <>{children}<span style={{ color: GREEN }}>.</span></>;
const photo = (p) => photoUrl(p.photo);
// Which part of the photo shows (dragged in the editor; otherwise the Figma's framing or centred).
const at = (p) => {
  const ps = p.pos || photoPos(p.photo);
  return ps ? `${ps.x}% ${ps.y}%` : "50% 50%";
};

// White bar with the centred Elevation logo.
function Header() {
  return (
    <div className="abs" style={{ left: 0, top: 0, width: 1920, height: 100, background: "#fff" }}>
      <Img src="/brand26/logo-dark.svg" style={{ left: 872.46, top: 31, width: 175.07, height: 38, objectFit: "contain" }} />
    </div>
  );
}

// Calendar icon and the target period; dark text on light slides.
function Footer({ period, color = "#fff" }) {
  return (
    <div className="abs" style={{ left: 0, top: 975, width: 1920, height: 105, borderTop: "1px solid #939393", display: "flex", alignItems: "center", padding: "0 100px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
        <Img src={A + "sbm-calendar.svg"} style={{ position: "static", width: 35, height: 35 }} />
        <span className="trim" style={{ fontWeight: 400, fontSize: 20, lineHeight: 1.6, color, whiteSpace: "nowrap" }}>{period}</span>
      </div>
    </div>
  );
}

const Dots = ({ style }) => <Img src={A + "sbm-dots.svg"} style={{ width: 360, height: 364, ...style }} />;

// A photo panel with the Figma's dark wash.
function Shaded({ x, w, p }) {
  return (
    <div className="abs" style={{ left: x, top: 100, width: w, height: 980, overflow: "hidden" }}>
      <Img src={photo(p)} style={{ left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: at(p) }} />
      <div className="abs full" style={{ background: "rgba(0,0,0,0.55)" }} />
      <div className="abs full" style={{ background: "linear-gradient(to bottom, rgba(102,102,102,0), rgba(0,0,0,0.55))", mixBlendMode: "multiply" }} />
    </div>
  );
}

// ---- 01 Title slide ------------------------------------------------------------------
function CoverSlide({ p, d }) {
  return (
    <div className="pp pp26" style={{ background: INK }}>
      <Img src={photo(p)} style={{ left: 0, top: 0, width: 1920, height: 1080, objectFit: "cover", objectPosition: at(p) }} />
      <div className="abs full" style={{ background: "rgba(0,0,0,0.75)" }} />
      <div className="abs full" style={{ background: "linear-gradient(to bottom, rgba(255,255,255,0.75), rgba(22,22,22,0.75))", mixBlendMode: "multiply" }} />
      <Dots style={{ left: -230, top: 358 }} />
      <Dots style={{ left: 1789, top: 358 }} />
      <Img src="/brand26/logo-white.svg" style={{ left: 660, top: 377, width: 599.68, height: 142.62, objectFit: "contain" }} />
      <Fit className="abs col" margin={[0, 0]} style={{ left: 260, top: 540, width: 1400, height: 400, gap: px(39), alignItems: "center", textAlign: "center" }}>
        <div className="col" style={{ gap: px(15), alignItems: "center", width: "100%" }}>
          {has(p.title) ? <p className="pre" style={{ fontWeight: 600, fontSize: px(85), lineHeight: "normal", letterSpacing: -0.85, color: "#fff" }}><Dot>{stripDot(p.title)}</Dot></p> : null}
          {has(p.subtitle) ? <p className="pre" style={{ fontWeight: 500, fontSize: px(32), lineHeight: "normal", letterSpacing: -1.6, color: GREEN }}>{p.subtitle}</p> : null}
        </div>
        {has(p.body) ? <p className="pre" style={{ fontWeight: 400, fontSize: px(24), lineHeight: "normal", letterSpacing: -1.2, color: "#fff" }}>{p.body}</p> : null}
      </Fit>
      <Footer period={d.period} />
      <Header />
    </div>
  );
}

// "Label: text" lines, with the label in bold (text before a colon near the start of the line).
function LabelLines({ text }) {
  const rows = String(text || "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <div style={{ width: 885, fontWeight: 400, fontSize: px(20), lineHeight: px(30), color: INK }}>
      {rows.map((l, i) => {
        const m = l.match(/^([^:]{1,45}:)(.*)$/);
        return <p key={i} className="pre">{m ? <><b style={{ fontWeight: 700 }}>{m[1]}</b>{m[2]}</> : l}</p>;
      })}
    </div>
  );
}

// ---- 02 The Process ------------------------------------------------------------------
function ProcessSlide({ p, d }) {
  return (
    <div className="pp pp26" style={{ background: "#fff" }}>
      <Fit className="abs col" margin={[0, 100]}
        style={{ left: 0, top: 100, width: 1235, height: 980, background: OFF, justifyContent: "center", gap: px(20), padding: "30px 150px 135px 100px" }}>
        {has(p.title) ? <p className="pre" style={{ fontWeight: 600, fontSize: px(75), lineHeight: 1, letterSpacing: -0.75, color: INK }}><Dot>{stripDot(p.title)}</Dot></p> : null}
        {has(p.body) ? <LabelLines text={p.body} /> : null}
        {p.points.filter((it) => has(it.h) || has(it.t)).map((it, i) => (
          <div key={i} className="col" style={{ gap: px(12), width: "100%" }}>
            {has(it.h) ? <p className="pre" style={{ fontWeight: 700, fontSize: px(20), lineHeight: px(30), color: INK }}>{it.h}</p> : null}
            {has(it.t) ? (
              <div style={{ borderLeft: "1px solid #999", padding: `${px(6)} 0 ${px(6)} 25px`, width: "100%" }}>
                <p className="pre" style={{ fontWeight: 400, fontSize: px(20), lineHeight: 1.55, color: INK, maxWidth: 860 }}>{String(it.t).trim()}</p>
              </div>
            ) : null}
          </div>
        ))}
      </Fit>
      <div className="abs" style={{ left: 1235, top: 0, width: 685, height: 1080, background: INK }} />
      <Img src={photo(p)} style={{ left: 1042, top: 148, width: 675, height: 732, objectFit: "cover", objectPosition: at(p), borderRadius: 10 }} />
      <Dots style={{ left: 1781, top: 358 }} />
      <Footer period={d.period} color={INK} />
      <Header />
    </div>
  );
}

// ---- Key skills: green-ruled points with a heading -------------------------------------
function Point({ it }) {
  return (
    <div className="col" style={{ borderLeft: `2px solid ${GREEN}`, paddingLeft: 25, width: "100%", gap: px(12), color: "#fff" }}>
      {has(it.h) ? <p className="pre" style={{ fontWeight: 500, fontSize: px(30), lineHeight: 1.4 }}><Dot>{stripDot(it.h)}</Dot></p> : null}
      {has(it.t) ? <p className="pre" style={{ fontWeight: 400, fontSize: px(18), lineHeight: 1.5, maxWidth: 916 }}>{String(it.t).trim()}</p> : null}
    </div>
  );
}

const Pill = ({ label }) => (
  <div style={{ border: "2px solid #fff", borderRadius: 100, padding: `${px(12)} 25px`, flex: "none", alignSelf: "flex-start" }}>
    <p style={{ fontWeight: 400, fontSize: px(18), lineHeight: 1.6, color: "#fff", whiteSpace: "nowrap" }}>{label}</p>
  </div>
);

function Points({ p, x }) {
  return (
    <Fit className="abs col" margin={[20, 105]} style={{ left: x, top: 100, width: 1141, height: 980, justifyContent: "center", gap: px(32), padding: "20px 100px 105px" }}>
      {has(p.pill) ? <Pill label={p.pill} /> : null}
      {x === 0 && has(p.title) ? <p className="pre" style={{ fontWeight: 600, fontSize: px(75), lineHeight: 1, letterSpacing: -0.75, color: "#fff" }}><Dot>{stripDot(p.title)}</Dot></p> : null}
      {p.points.filter((it) => has(it.h) || has(it.t)).map((it, i) => <Point key={i} it={it} />)}
    </Fit>
  );
}

// 03/05/07: photo on the left with the dots and the section heading, points on dark.
function Skills1Slide({ p, d }) {
  return (
    <div className="pp pp26" style={{ background: INK }}>
      <Shaded x={0} w={779} p={p} />
      <Points p={p} x={779} />
      <div className="abs" style={{ left: -191, top: 700, transform: "translateY(-50%)", display: "flex", alignItems: "center", gap: 44 }}>
        <Dots style={{ position: "static", flex: "none" }} />
        <Fit className="col" margin={[0, 0]} style={{ position: "relative", gap: px(30), width: 540, maxHeight: 640, justifyContent: "center" }}>
          {has(p.title) ? <p className="pre" style={{ fontWeight: 500, fontSize: px(75), lineHeight: 1.25, letterSpacing: -0.75, color: "#fff", maxWidth: 483 }}><Dot>{stripDot(p.title)}</Dot></p> : null}
          {has(p.subtitle) ? <p className="pre" style={{ fontWeight: 500, fontSize: px(32), lineHeight: 1.6, color: GREEN }}>{p.subtitle}</p> : null}
        </Fit>
      </div>
      <Footer period={d.period} />
      <Header />
    </div>
  );
}

// 04/06: points on dark, photo on the right.
function Skills2Slide({ p, d }) {
  return (
    <div className="pp pp26" style={{ background: INK }}>
      <Points p={p} x={0} />
      <Shaded x={1141} w={779} p={p} />
      <Footer period={d.period} />
      <Header />
    </div>
  );
}

// ---- 08 Targets & KPIs -----------------------------------------------------------------
function Table({ t }) {
  const rows = t.rows.filter((r) => has(r.l) || has(r.v));
  return (
    <div className="col" style={{ width: 820, flex: "none" }}>
      <div style={{ display: "flex", gap: 30, alignItems: "center", borderBottom: `2px solid ${GREEN}`, paddingBottom: px(16), fontWeight: 500, lineHeight: 1.4 }}>
        <p className="pre" style={{ width: 400, flex: "none", fontSize: px(30), color: "#fff" }}>{t.h}</p>
        <p className="pre" style={{ fontSize: px(22), color: GREEN }}>{t.col}</p>
      </div>
      {rows.map((r, i) => (
        <div key={i} style={{ display: "flex", gap: 30, alignItems: "center", borderBottom: "1px solid #454545", padding: `${px(16)} 0`, fontSize: px(20), lineHeight: 1.45, color: "#fff" }}>
          <p className="pre" style={{ width: 400, flex: "none", fontWeight: 400 }}>{r.l}</p>
          <p className="pre" style={{ flex: 1, minWidth: 0, fontWeight: 500 }}>{r.v}</p>
        </div>
      ))}
    </div>
  );
}

function TableSlide({ p, d }) {
  const tables = p.tables.filter((t) => has(t.h) || has(t.col) || t.rows.some((r) => has(r.l) || has(r.v)));
  return (
    <div className="pp pp26" style={{ background: INK }}>
      <Fit className="abs col" margin={[10, 105]} style={{ left: 0, top: 100, width: 1920, height: 980, justifyContent: "center", gap: px(45), padding: "10px 100px 105px" }}>
        {has(p.title) || has(p.subtitle) ? (
          <div className="col" style={{ gap: px(10) }}>
            {has(p.title) ? <p className="pre" style={{ fontWeight: 600, fontSize: px(75), lineHeight: 1, letterSpacing: -0.75, color: "#fff" }}><Dot>{stripDot(p.title)}</Dot></p> : null}
            {has(p.subtitle) ? <p className="pre" style={{ fontWeight: 500, fontSize: px(32), lineHeight: 1.4, color: GREEN }}>{p.subtitle}</p> : null}
          </div>
        ) : null}
        <div style={{ display: "flex", gap: 80, alignItems: "flex-start" }}>
          {tables.map((t, i) => <Table key={i} t={t} />)}
        </div>
      </Fit>
      <Footer period={d.period} />
      <Header />
    </div>
  );
}

// ---- Earlier template: photo on the left, dark panel ----------------------------------------
function ExpectSlide({ p, d }) {
  return (
    <div className="pp pp26" style={{ background: "#fff" }}>
      <div className="abs" style={{ left: 0, top: 100, width: 820, height: 980, background: OFF }} />
      <Fit className="abs col" margin={[30, 136]}
        style={{ left: 820, top: 100, width: 1100, height: 980, background: INK, justifyContent: "center", gap: px(32), padding: "100px 100px 150px 175px" }}>
        {has(p.title) ? <p className="pre" style={{ fontWeight: 600, fontSize: px(75), lineHeight: 1, letterSpacing: -0.75, color: "#fff" }}><Dot>{stripDot(p.title)}</Dot></p> : null}
        {has(p.subtitle) ? <p className="trim pre" style={{ fontWeight: 700, fontSize: px(20), lineHeight: px(30), color: "#fff" }}>{p.subtitle}</p> : null}
        {has(p.body) ? <p className="trim pre" style={{ fontWeight: 400, fontSize: px(18), lineHeight: 1.5, color: "#fff" }}>{p.body}</p> : null}
        <div className="col" style={{ gap: px(20), width: "100%" }}>
          {p.points.filter((it) => has(it.h) || has(it.t)).map((it, i) => (
            <div key={i} style={{ borderLeft: `2px solid ${GREEN}`, paddingLeft: 25, width: "100%", display: "flex", flexDirection: "column", gap: px(10), color: "#fff" }}>
              {has(it.h) ? <p className="trim pre" style={{ fontWeight: 500, fontSize: px(22), lineHeight: 1.4 }}><Dot>{stripDot(it.h)}</Dot></p> : null}
              {has(it.t) ? <p className="trim pre" style={{ fontWeight: 400, fontSize: px(17), lineHeight: 1.5 }}>{it.t}</p> : null}
            </div>
          ))}
        </div>
      </Fit>
      <Img src={photo(p)} style={{ left: 203, top: 148, width: 705, height: 742, objectFit: "cover", objectPosition: at(p), borderRadius: 10 }} />
      <Dots style={{ left: -223, top: 358 }} />
      <Footer period={d.period} color={INK} />
      <Header />
    </div>
  );
}

const RENDER = { cover: CoverSlide, process: ProcessSlide, skills1: Skills1Slide, skills2: Skills2Slide, table: TableSlide, expect: ExpectSlide };

// Every page in order, as {key, label, el}.
export function targetsSlides(input) {
  const d = normaliseTargets(input);
  return d.pages.map((p, i) => {
    const S = RENDER[p.design] || ProcessSlide;
    const name = [p.title, p.subtitle].filter(has).map((s) => String(s).replace(/\n/g, " ")).join(" – ") || (has(p.pill) ? p.pill : designById(p.design).name);
    return { key: `p${i}`, label: name, el: <S p={p} d={d} /> };
  });
}
