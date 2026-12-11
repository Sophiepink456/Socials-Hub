// 2026 rebrand: the carousels from the Brand System Figma.
//   3 Reasons (591:2657): dark cover, a photo slide per reason, light "Need help filling a role?" end.
//   Candidates of the Week (727:54): light cover, a photo slide per candidate, light "Lets Talk." end.
//   Multi-Vacancy (591:2457): "New Roles Available." cover, a photo slide per job, glass-card end.
import { Title, Pill, DarkPhoto, Progress, Point, lines26 } from "./jobs26";
import { Rich } from "./social26";

const G = "#BAE400";
const INK = "#161616";
const FULL = { position: "absolute", top: 0, left: 0, width: 1080, height: 1350 };
const clean = (s) => String(s || "").trim();

// A sentence with a green full stop (unless it ends in ? or !). Words are laid out one by one so the
// stop stays on the same line as the last word.
function Line({ text, size = 35, color = "#ffffff", weight = 500, family = "GSF Mid" }) {
  const t = clean(text).replace(/\.+$/, "");
  const ends = /[?!]$/.test(t);
  const words = t.split(/\s+/).filter(Boolean);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", color, fontFamily: family, fontSize: size, fontWeight: weight, lineHeight: 1.25 }}>
      {words.map((w, i) => (
        <span key={i} style={{ display: "flex", marginRight: i < words.length - 1 ? "0.25em" : 0 }}>
          {w}{!ends && i === words.length - 1 ? <span style={{ color: G }}>.</span> : null}
        </span>
      ))}
    </div>
  );
}

// The consultant's headshot, phone icon and "Name | number".
function ContactRow({ v, headshot, a, color }) {
  const name = clean(v.consultant);
  const phone = clean(v.phone);
  if (!name && !phone) return null;
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {headshot ? <img src={headshot} width={137} height={137} style={{ width: 137, height: 137, borderRadius: 69, objectFit: "cover", marginRight: 30 }} /> : null}
      <img src={a.asset("rb26/phone.svg")} width={39} height={39} style={{ marginRight: 20 }} />
      <div style={{ display: "flex", color, fontFamily: "GSF Mid", fontSize: 36, fontWeight: 500, lineHeight: 1.25 }}>
        {[name, phone].filter(Boolean).join(" | ")}
      </div>
    </div>
  );
}

// ---- 3 Reasons ---------------------------------------------------------------------------------
export function ReasonsCover26({ v, a, slides }) {
  const q = clean(v.question) || "*3 Reasons* Template";
  const n = q.replace(/\*/g, "").length;
  const size = n <= 24 ? 125 : n <= 44 ? 100 : 82;
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: INK }}>
      <img src={a.asset("rb26/st-black.jpg")} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 100, top: 100, width: 880, height: 830, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <Rich text={q} size={size} color="#ffffff" />
        {clean(v.subheader) ? <div style={{ display: "flex", marginTop: 30 }}><Line text={v.subheader} /></div> : null}
      </div>
      <Progress a={a} index={0} slides={slides} />
    </div>
  );
}

export function ReasonSlide26({ v, n, photo, a, slides }) {
  const title = clean(v[`r${n}`]) || `Reason ${n}`;
  const text = clean(v[`r${n}text`]);
  const size = text.length > 200 ? 30 : 35;
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF" }}>
      <DarkPhoto photo={photo} />
      <div style={{ position: "absolute", left: 100, top: 100, display: "flex" }}><Pill text={`Reason ${n}`} /></div>
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: 1350, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Title text={title} size={title.length > 26 ? 68 : 80} />
        {text ? <div style={{ display: "flex", marginTop: 35 }}><Line text={text} size={size} /></div> : null}
      </div>
      <Progress a={a} index={n} slides={slides} />
    </div>
  );
}

// Light end slide: big question, the green "Lets Talk" label and the consultant.
export function ReasonsEnd26({ v, headshot, a, slides }) {
  const q = clean(v.closing) || "Need help filling a role?";
  const size = q.length > 40 ? 90 : q.length > 26 ? 110 : 125;
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: "#ebebeb" }}>
      <img src={a.asset("rb26/page-light.jpg")} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: 1350, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Rich text={q} size={size} color={INK} dot={false} />
        <div style={{ display: "flex", marginTop: 50 }}>
          <div style={{ display: "flex", alignItems: "center", height: 74, padding: "0 30px", borderRadius: 40, background: G, color: INK, fontFamily: "GSF Mid", fontSize: 35, fontWeight: 500 }}>Let’s Talk</div>
        </div>
        <div style={{ display: "flex", marginTop: 50 }}><ContactRow v={v} headshot={headshot} a={a} color={INK} /></div>
      </div>
      <Progress a={a} index={slides - 1} slides={slides} light />
    </div>
  );
}

// ---- Candidates of the Week ----------------------------------------------------------------------
export function CandidatesCover26({ v, a, slides }) {
  const title = clean(v.title) || "Candidates of The Week";
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: "#ebebeb" }}>
      <img src={a.asset("rb26/page-light.jpg")} width={1080} height={1350} style={FULL} />
      {clean(v.division) ? <div style={{ position: "absolute", left: 100, top: 100, display: "flex" }}><Pill text={v.division} /></div> : null}
      <div style={{ position: "absolute", left: 100, top: 100, width: 880, height: 900, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <Title text={title} size={title.length > 30 ? 100 : 125} color={INK} />
        {clean(v.intro) ? <div style={{ display: "flex", marginTop: 30 }}><Line text={v.intro} color={INK} /></div> : null}
      </div>
      <Progress a={a} index={0} slides={slides} light />
    </div>
  );
}

export function CandidateSlide26({ v, n, photo, a, slides }) {
  const title = clean(v[`c${n}`]) || `Candidate ${n}`;
  const items = lines26(v[`c${n}points`]).slice(0, 6);
  const size = items.join(" ").length > 260 ? 30 : 35;
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF" }}>
      <DarkPhoto photo={photo} />
      <div style={{ position: "absolute", left: 100, top: 100, display: "flex" }}><Pill text={`Candidate ${n}`} /></div>
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: 1350, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Title text={title} size={title.length > 24 ? 80 : 90} />
        <div style={{ display: "flex", flexDirection: "column", marginTop: 40 }}>
          {items.map((t, i) => <Point key={i} text={t} size={size} first={i === 0} a={a} gap={items.length > 4 ? 26 : 40} />)}
        </div>
      </div>
      <Progress a={a} index={n} slides={slides} />
    </div>
  );
}

export function CandidatesEnd26({ v, headshot, a, slides }) {
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: "#ebebeb" }}>
      <img src={a.asset("rb26/page-light.jpg")} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 100, top: 0, width: 880, height: 1350, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Title text={clean(v.closing) || "Lets Talk"} size={125} color={INK} />
        {clean(v.closingText) ? <div style={{ display: "flex", marginTop: 40, color: INK, fontFamily: "GSF Mid", fontSize: 35, fontWeight: 500, lineHeight: 1.25 }}>{v.closingText}</div> : null}
        <div style={{ display: "flex", marginTop: 50 }}><ContactRow v={v} headshot={headshot} a={a} color={INK} /></div>
      </div>
      <Progress a={a} index={slides - 1} slides={slides} light />
    </div>
  );
}

// ---- Multi-Vacancy -----------------------------------------------------------------------------------
export function VacanciesCover26({ v, a, slides }) {
  const head = clean(v.coverTitle) || "*New* Roles Available";
  const n = head.replace(/\*/g, "").length;
  const size = n <= 20 ? 200 : n <= 30 ? 160 : 125;
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: INK }}>
      <img src={a.asset("rb26/st-dark.jpg")} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 100, top: 190, width: 880, display: "flex", flexDirection: "column" }}>
        <Rich text={head} size={size} color="#ffffff" />
        <div style={{ display: "flex", marginTop: 30 }}><Line text={clean(v.coverLine) || "New opportunities to explore"} size={40} weight={400} /></div>
      </div>
      <Progress a={a} index={0} slides={slides} />
    </div>
  );
}

export function VacancyJob26({ job, n, photo, a, slides }) {
  const title = clean(job.title) || "Job Title";
  const info = [job.salaryText, job.location].map(clean).filter(Boolean).join(" | ");
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF" }}>
      <DarkPhoto photo={photo} />
      {clean(job.division) ? <div style={{ position: "absolute", left: 100, top: 100, display: "flex" }}><Pill text={job.division} /></div> : null}
      <div style={{ position: "absolute", left: 100, top: 200, width: 880, height: 734, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <Title text={title} size={title.length > 34 ? 82 : 100} lh={1.25} />
        {info ? <div style={{ display: "flex", marginTop: 35, color: "#ffffff", fontFamily: "GSF Mid", fontSize: 35, fontWeight: 400, lineHeight: 1.25 }}>{info}</div> : null}
      </div>
      <Progress a={a} index={n} slides={slides} />
    </div>
  );
}

export function VacanciesEnd26({ v, a, slides }) {
  const phone = clean(v.endPhone) || "01709 723 248";
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: INK }}>
      <img src={a.asset("rb26/st-black.jpg")} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 100, top: 415, width: 880, display: "flex", flexDirection: "column", padding: 50, borderRadius: 30,
        background: "rgba(217,217,217,0.10)", border: "1px solid rgba(255,255,255,0.14)", boxShadow: "0px 15px 22px rgba(0,0,0,0.25)" }}>
        <Title text={clean(v.endTitle) || "You swiped for a reason"} size={90} lh={1.25} />
        <div style={{ display: "flex", marginTop: 34, color: "#ffffff", fontFamily: "GSF Mid", fontSize: 32, fontWeight: 400, lineHeight: 1.25 }}>
          {clean(v.endText) || "One conversation could change where you’re headed."}
        </div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 34 }}>
          <img src={a.asset("rb26/phone.svg")} width={39} height={39} style={{ marginRight: 20 }} />
          <span style={{ color: "#ffffff", fontSize: 28, fontWeight: 600 }}>{phone}</span>
          <img src={a.asset("rb26/mouse.svg")} width={39} height={40} style={{ marginLeft: 45, marginRight: 20 }} />
          <span style={{ color: "#ffffff", fontSize: 28, fontWeight: 600, letterSpacing: "-1.4px" }}>www.elevationrg.com</span>
        </div>
      </div>
      <Progress a={a} index={slides - 1} slides={slides} />
    </div>
  );
}
