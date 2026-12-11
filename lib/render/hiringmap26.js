// The Hiring Map carousel (Figma 618:560): a cover, then one map slide per sector with a role list
// on the left and numbered pins on a map of the area.
import { Progress } from "./jobs26";
import { Rich } from "./social26";
import { parseRoles, makeView, mapSvg, placePins } from "../hiringmap";

const G = "#BAE400";
const INK = "#161616";
const FULL = { position: "absolute", top: 0, left: 0, width: 1080, height: 1350 };
const clean = (s) => String(s || "").trim();

export function MapCover26({ v, a, slides }) {
  const title = clean(v.coverTitle) || "*The Hiring* Map";
  const n = title.replace(/\*/g, "").length;
  const size = n <= 16 ? 175 : n <= 26 ? 140 : 110;
  const line = clean(v.coverLine).replace(/\.+$/, "");
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: "#0a0a0a" }}>
      <img src={a.asset("rb26/map-cover.jpg")} width={1080} height={1350} style={FULL} />
      <div style={{ position: "absolute", left: 118, top: 100, width: 880, height: 822, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <Rich text={title} size={size} color="#ffffff" />
        {line ? (
          <div style={{ display: "flex", marginTop: 30, color: "#ffffff", fontFamily: "GSF Mid", fontSize: 35, fontWeight: 500, lineHeight: 1.25 }}>
            {line}{/[?!]$/.test(line) ? null : <span style={{ color: G }}>.</span>}
          </div>
        ) : null}
      </div>
      <Progress a={a} index={0} slides={slides} />
    </div>
  );
}

const Num = ({ n, size }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: size, height: size, borderRadius: size,
    border: `1px solid ${G}`, background: "rgba(22,22,22,0.6)", color: "#ffffff", fontSize: size > 30 ? 20 : 15, lineHeight: 1 }}>{n}</div>
);

export function MapSlide26({ v, n, a, slides }) {
  const heading = clean(v[`m${n}heading`]);
  const { roles, pins } = parseRoles(v[`m${n}roles`]);
  const view = makeView({ area: v.area, pins, fit: clean(v.mapView) !== "Whole area" });
  const svg = mapSvg(view);
  const placed = placePins(pins, view);
  const many = roles.length > 8;
  // next/og needs a set width to wrap text, so size the list box from its longest line.
  const longest = Math.max(heading.length * 16, ...roles.map((r) => Math.max(r.title.length, r.salary.length) * 13.4 + 47), 240);
  const boxW = Math.min(440, Math.ceil(longest) + 50);
  const gap = many ? 18 : 25;
  return (
    <div style={{ ...FULL, display: "flex", fontFamily: "GSF", background: INK }}>
      <img src={a.asset("rb26/map-page.jpg")} width={1080} height={1350} style={FULL} />
      <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={1080} height={1350} style={FULL} />

      {/* Lines from a moved label back to its true spot */}
      {placed.pins.filter((p) => !p.off && (Math.abs(p.y + 12.5 - p.dot[1]) > 3 || p.flipped)).map((p) => {
        const sx = p.flipped ? p.x + p.w - 12.5 : p.x + 12.5, sy = p.y + 12.5;
        const [ex, ey] = p.dot;
        const len = Math.hypot(ex - sx, ey - sy), ang = (Math.atan2(ey - sy, ex - sx) * 180) / Math.PI;
        return [
          <div key={`l${p.n}`} style={{ position: "absolute", left: sx, top: sy, width: len, height: 1, background: "rgba(186,228,0,0.6)", transform: `rotate(${ang}deg)`, transformOrigin: "0 0" }} />,
          <div key={`d${p.n}`} style={{ position: "absolute", left: ex - 4, top: ey - 4, width: 8, height: 8, borderRadius: 8, background: G }} />,
        ];
      })}

      {placed.offCount ? (
        <img src={a.asset("rb26/map-arrow.svg")} width={39} height={127} style={{ position: "absolute", left: 841, top: 1059 - (placed.offCount - 1) * 40 - 140 }} />
      ) : null}

      {placed.pins.map((p) => (
        <div key={p.n} style={{ position: "absolute", left: p.x, top: p.y, display: "flex", alignItems: "center", flexDirection: p.flipped ? "row-reverse" : "row" }}>
          <Num n={p.n} size={25} />
          <div style={{ display: "flex", margin: p.flipped ? "0 10px 0 0" : "0 0 0 10px", color: "#ffffff", fontSize: 20, lineHeight: "25px", textTransform: "uppercase", whiteSpace: "nowrap" }}>{p.label}</div>
        </div>
      ))}

      <div style={{ position: "absolute", left: 46, top: 47, display: "flex", flexDirection: "column", padding: 25, borderRadius: 10,
        background: "rgba(22,22,22,0.75)", border: `1px solid ${G}`, width: boxW }}>
        {heading ? <div style={{ display: "flex", width: boxW - 52, color: G, fontFamily: "GSF Mid", fontSize: 25, fontWeight: 500, lineHeight: 1.25, textTransform: "uppercase", marginBottom: gap }}>{heading}</div> : null}
        {roles.map((r, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", marginTop: i ? gap : 0 }}>
            <Num n={r.n} size={37} />
            <div style={{ display: "flex", flexDirection: "column", width: boxW - 52 - 47, marginLeft: 10, color: "#ffffff", fontSize: 20, lineHeight: "25px", textTransform: "uppercase" }}>
              <span>{r.title || "Job title"}</span>
              {r.salary ? <span>{r.salary}</span> : null}
            </div>
          </div>
        ))}
      </div>

      <Progress a={a} index={n} slides={slides} />
    </div>
  );
}
