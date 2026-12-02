// Lay out an uploaded document as hub pages, following a description of the look the consultant
// typed in ("like the Our Approach page", "dark, two columns", …). Claude places the boxes;
// everything it sends back is checked and kept inside the page before it's used.
import { askClaude, parseJson, hasClaude } from "../../../../lib/server/claude";
import { STOCK_PHOTOS } from "../../../../lib/proposal/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const strip = (html) => String(html || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/[ \t]+/g, " ").trim();

// The document as plain marked-up text for Claude.
function docText(doc) {
  const out = [];
  for (const b of (doc && doc.blocks) || []) {
    if (/^h[1-6]$/.test(b.type)) out.push(`${"#".repeat(Number(b.type[1]))} ${strip(b.html || b.text)}`);
    else if (b.type === "p" || b.type === "note") out.push(strip(b.html));
    else if (b.type === "ul" || b.type === "ol") (b.items || []).forEach((it) => out.push(`- ${strip(it.html)}`));
    else if (b.type === "table") out.push("TABLE:\n" + (b.rows || []).map((r) => r.map(strip).join(" | ")).join("\n"));
    else if (b.type === "sign") out.push(`${strip(b.label)}: ____`);
  }
  return out.filter(Boolean).join("\n\n");
}

const DESIGNS = `Our existing page designs (1920 x 1080; the footer bar covers y 964-1080; keep everything between x 100-1820 and y 100-900 unless a photo should bleed to the edge):
- Our Understanding: heading top-left (x100,y100), text in one column on the left (x100, width about 1000); a tall photo on the right (x1235, y0, w685, h964).
- About: photo on the left (x0, y0, w833, h964); heading and text on the right (x933, width 887).
- Role Profile: photo on the left (x0, y0, w908, h964); heading and details on the right (x1008, width 812).
- Our Approach: a photo banner across the top (x0, y0, w1920, h375); heading under it (x100, y430); points in 3-4 equal columns across the page underneath.
- Search Process: heading top-left; numbered stages in columns across the middle of the page.
- Terms & Fees: dark page; heading and key text in a narrow column on the left (x100, width 470); a photo top right (x670, y0, w1250, h640); four short points in columns underneath it.
- Next Steps: big heading on the left (size 75-100) with text to its right; a row of numbered steps underneath.
- Standard: heading top-left, text full width underneath, tables full width.`;

const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : d; };
const rid = () => Math.random().toString(36).slice(2, 10);

function clean(pages, fallbackBg) {
  let photo = 0;
  return (Array.isArray(pages) ? pages : []).slice(0, 15).map((pg) => {
    const heading = String(pg.heading || "").trim().slice(0, 60) || "New page";
    const bg = pg.bg === "dark" ? "dark" : pg.bg === "light" ? "light" : fallbackBg;
    const h = pg.head || {};
    const head = { x: num(h.x, 0, 1800, 100), y: num(h.y, 0, 1000, 100), w: num(h.w, 200, 1920, 1720) };
    const blocks = (Array.isArray(pg.blocks) ? pg.blocks : []).slice(0, 14).map((b) => {
      const base = { id: rid(), x: num(b.x, 0, 1860, 100), y: num(b.y, 0, 1040, 240), w: num(b.w, 120, 1920, 1720) };
      if (base.x + base.w > 1920) base.w = 1920 - base.x;
      if (b.type === "heading") return { ...base, type: "heading", text: String(b.text || "").slice(0, 120), size: num(b.size, 24, 100, 40) };
      if (b.type === "table") {
        const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 40).map((r) => (Array.isArray(r) ? r : [r]).slice(0, 8).map((c) => String(c ?? "").slice(0, 300)));
        if (!rows.length) return null;
        const cols = Math.max(...rows.map((r) => r.length));
        return { ...base, type: "table", header: b.header !== false, size: num(b.size, 12, 28, 20), rows: rows.map((r) => Array.from({ length: cols }, (_, j) => r[j] ?? "")) };
      }
      if (b.type === "image" || b.type === "photo") {
        const src = STOCK_PHOTOS[(num(b.photo, 1, 99, photo + 1) - 1) % STOCK_PHOTOS.length];
        photo++;
        return { ...base, type: "image", src, h: num(b.h, 60, 1080, 400) };
      }
      const text = String(b.text || "").slice(0, 3000);
      return text.trim() ? { ...base, type: "text", text, size: num(b.size, 12, 40, 22) } : null;
    }).filter(Boolean);
    return { heading, bg, head, blocks };
  }).filter((pg) => pg.blocks.length || pg.heading);
}

export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  if (!hasClaude()) return Response.json({ error: "Claude isn't set up on the hub" }, { status: 503 });
  const style = String(body.style || "").slice(0, 600);
  const bg = body.bg === "dark" ? "dark" : "light";
  const text = docText(body.doc).slice(0, 24000);
  if (!text.trim()) return Response.json({ error: "The document looks empty." }, { status: 400 });
  try {
    const { text: reply, truncated } = await askClaude({
      maxTokens: 16000,
      returnMeta: true,
      system: "You lay out documents as branded presentation pages for Elevation Recruitment and reply with JSON only.",
      content: [{ type: "text", text: `Turn this document into pages for a ${body.kind === "pack" ? "candidate information pack" : "recruitment proposal"}.

How the person wants the pages to look (follow this closely):
"""${style}"""

${DESIGNS}

Rules:
- Every page is 1920 x 1080 pixels. Each page has a heading (put it in "heading"; place it with "head": {"x","y","w"}; it is drawn about 66px tall at size 60).
- Background: "light" or "dark" per page (default "${bg}" unless the description says otherwise).
- Boxes ("blocks"), each with x, y (top-left) and w (width) in pixels. Heights are automatic, so leave room: text at size 22 is about 32px per line and fits about 85 characters per 1000px of width; a table row is about 50px at size 20.
  - {"type":"text","text":"…","size":22} — paragraphs separated by a blank line; "- " starts a bullet point; "## " starts a semibold subheading line.
  - {"type":"table","rows":[["Heading","Heading"],["…","…"]],"header":true,"size":20}
  - {"type":"heading","text":"…","size":40} — a smaller heading inside the page.
  - {"type":"image","photo":1,"h":400} — one of our office photos (photo 1-${STOCK_PHOTOS.length}); use only when the described look has a photo.
- Keep text and tables between x 100 and 1820 and above y 900 (the footer starts at 964). Line boxes up neatly: use the same left edge (usually x 100) for boxes in the same column, and leave 30-40px between boxes.
- Include ALL of the document's wording, word for word (you may only split it up). Start a new page for each main section, and carry long sections on to more pages with the same heading rather than overfilling a page. At most 15 pages.

Reply with JSON only: {"pages":[{"heading":"…","bg":"light","head":{"x":100,"y":100,"w":1720},"blocks":[…]}]}

The document:
"""
${text}
"""` }],
    });
    const j = parseJson(reply);
    const pages = clean(j.pages, bg);
    if (!pages.length) throw new Error("No pages came back");
    return Response.json({ pages, truncated: !!truncated });
  } catch (e) {
    console.error("page layout failed", e);
    return Response.json({ error: e.message || "Couldn't lay the pages out." }, { status: 502 });
  }
}
