// "Promotional Targets" slide deck (Figma VMcfaFsDxK8MrMFMo7RSte, "Senior Business Manager Targets
// (Sarah) - Dec 26"). The deck is a list of pages. Each page uses one of the Figma's slide designs
// and has its own title, subtitle, body text, points and tables. The wording below is the Figma's.

// The slide designs, and which boxes each one shows in the editor.
export const DESIGNS = [
  { id: "cover", name: "Title slide", desc: "Logo, big title and name over a dark photo",
    fields: ["title", "subtitle", "body", "photo"], photo: "sbm-title" },
  { id: "process", name: "The Process", desc: "Light panel with labelled sections, photo on the right",
    fields: ["title", "body", "points", "photo"], photo: "sbm-process" },
  { id: "skills1", name: "Photo with heading, points on dark", desc: "Like “Key Skills – Page 1/2” and “Areas of Development”",
    fields: ["title", "subtitle", "pill", "points", "photo"], photo: "sbm-oper1" },
  { id: "skills2", name: "Points on dark, photo on the right", desc: "Like “Key Skills – Page 2/2”",
    fields: ["pill", "title", "points", "photo"], photo: "sbm-oper2" },
  { id: "table", name: "Targets & KPIs", desc: "Title and two tables of measures and targets",
    fields: ["title", "subtitle", "tables"] },
  { id: "expect", name: "Photo on the left, dark panel", desc: "From the earlier template",
    fields: ["title", "subtitle", "body", "points", "photo"], photo: "expect-photo" },
];
export const designById = (id) => DESIGNS.find((x) => x.id === id) || DESIGNS[1];

// What each box is called for each design.
export const LABELS = {
  cover: { title: "Title", subtitle: "Subtitle (green)", body: "Line under the subtitle" },
  process: { title: "Title", body: "Lines under the title (text before a colon is bold, e.g. “Target Duration: 12 months”)", points: "Sections: a bold label with text under a grey line" },
  skills1: { title: "Heading on the photo", subtitle: "Subtitle on the photo (green, optional)", pill: "Page label (e.g. Page 1/2, optional)", points: "Points" },
  skills2: { pill: "Page label (e.g. Page 2/2, optional)", title: "Title (optional)", points: "Points" },
  table: { title: "Title", subtitle: "Subtitle (green)" },
  expect: { title: "Title", subtitle: "Subtitle (bold label)", body: "Body text (optional)", points: "Points with a green line (heading optional)" },
};

// The office photo library (public/slt/photos, from the "Division Pics" folders). Each photo
// lists the folders it was in; a few are in more than one.
import LIBRARY from "./photos.json";
export const LIBRARY_PHOTOS = LIBRARY;
export const FOLDERS = [...new Set(LIBRARY.flatMap((p) => p.folders))].sort((a, b) => (a === "Group Pics & Scenery") - (b === "Group Pics & Scenery") || a.localeCompare(b));
// Divisions to choose from when starting (every folder except the general group shots).
export const DIVISIONS = FOLDERS.filter((f) => f !== "Group Pics & Scenery");
const libById = new Map(LIBRARY.map((p) => [p.id, p]));
export const libPhoto = (id) => libById.get(String(id || "").replace(/^lib:/, "")) || null;

// A page's photo is either one of the template's ("process-photo") or from the library ("lib:<id>").
export const photoUrl = (id) => (String(id).startsWith("lib:") ? `/slt/photos/${id.slice(4)}.jpg` : `/slt/targets/${id}.jpg`);
export const thumbUrl = (id) => (String(id).startsWith("lib:") ? `/slt/photos/t/${id.slice(4)}.jpg` : `/slt/targets/${id}.jpg`);
const validPhoto = (id) => (String(id || "").startsWith("lib:") ? !!libPhoto(id) : PHOTOS.some((x) => x.id === id));

// The shape of each design's photo space (width x height, in slide pixels).
export function photoSlot(p) {
  switch (p.design) {
    case "cover": return { w: 1920, h: 1080 };
    case "process": return { w: 675, h: 732 };
    case "expect": return { w: 705, h: 742 };
    default: return { w: 779, h: 980 };
  }
}

// Fill every page's photo from a division's folder, each photo used once, picking the ones whose
// shape best suits each space. When the division runs out, a page keeps the photo it already has.
export function applyDivision(d, division) {
  const pool = LIBRARY.filter((x) => x.folders.includes(division));
  const used = new Set();
  const pages = d.pages.map((p) => {
    if (!designById(p.design).fields.includes("photo")) return p;
    const slot = photoSlot(p);
    const want = Math.log(slot.w / slot.h);
    let best = null, score = Infinity;
    for (const x of pool) {
      if (used.has(x.id)) continue;
      const sc = Math.abs(Math.log(x.w / x.h) - want);
      if (sc < score) { score = sc; best = x; }
    }
    if (!best) return p;
    used.add(best.id);
    return { ...p, photo: `lib:${best.id}`, pos: null };
  });
  return { ...d, division, pages };
}

// For a page added later: the best unused photo from the chosen division, if there is one.
export function divisionPhotoFor(d, page) {
  if (!d.division) return page;
  const inUse = new Set(d.pages.map((p) => p.photo));
  const pool = LIBRARY.filter((x) => x.folders.includes(d.division) && !inUse.has(`lib:${x.id}`));
  if (!pool.length) return page;
  const slot = photoSlot(page);
  const want = Math.log(slot.w / slot.h);
  pool.sort((a, b) => Math.abs(Math.log(a.w / a.h) - want) - Math.abs(Math.log(b.w / b.h) - want));
  return { ...page, photo: `lib:${pool[0].id}`, pos: null };
}

// Photos from the template to choose from. `pos` is which part shows until it's dragged.
export const PHOTOS = [
  { id: "sbm-title", label: "Team meeting (wide)" },
  { id: "sbm-process", label: "Consultant laughing at a meeting" },
  { id: "sbm-oper1", label: "Team round a desk", pos: { x: 39, y: 100 } },
  { id: "sbm-oper2", label: "Three colleagues on the office floor", pos: { x: 15, y: 0 } },
  { id: "sbm-behav1", label: "Two at a desk" },
  { id: "sbm-behav2", label: "Four on a sofa", pos: { x: 8, y: 50 } },
  { id: "sbm-areas", label: "Hands on a laptop" },
  { id: "title-bg", label: "Earlier template: team meeting" },
  { id: "process-photo", label: "Earlier template: consultant at her desk" },
  { id: "expect-photo", label: "Earlier template: meeting room" },
  { id: "oper1-photo", label: "Earlier template: team round a laptop" },
  { id: "oper2-photo", label: "Earlier template: two at a desk" },
  { id: "behav1-photo", label: "Earlier template: office floor" },
  { id: "behav2-photo", label: "Earlier template: celebrating" },
];
export const photoPos = (id) => (PHOTOS.find((x) => x.id === id) || {}).pos || null;

const OPER1 = [
  { h: "Fee Generation", t: "Consistently deliver against your monthly fee target by keeping a clear view of what’s likely to bill, when it’s likely to land and where the gaps are. Review your pipeline each week and prioritise the actions most likely to win a job, move a placement forward or secure a fee. Use your strongest months to identify what worked and repeat it more consistently across the year." },
  { h: "KPIs", t: "Take ownership of your weekly KPIs and protect time for BD, even when you’re busy delivering. Be deliberate about who you call and why. Review which conversations lead to qualified jobs, interviews and placements. Where the activity is there but the return is low, change who you’re targeting, how you approach them or how much time you give them." },
  { h: "Quick Wins", t: "Act quickly when a client mentions an upcoming hire, a strong candidate becomes available or you meet someone who fits a role you’re already working. Know who else could use that candidate across South Yorkshire and make a targeted introduction while the opportunity is live. Agree a next step and always follow it through." },
];
const OPER2 = [
  { h: "Commercial Strategy", t: "Maintain a focused BD plan for your South Yorkshire Business Support market, covering roles up to £100k. Prioritise existing clients with repeat hiring potential and target businesses where you have a clear reason to approach. Keep future job flow on the agenda during strong billing months and flag gaps early to Kelly or Steph so you can agree where to focus." },
  { h: "Client Management & Negotiation", t: "Keep selling in every email, candidate spec, lead follow-up and proposal. Give the client a reason to act and be clear about the next step you want them to take. Keep working with Steph on your written approach and how you negotiate fees and terms. The marginal gains matter here. How you introduce a candidate, ask for a meeting or explain the value behind your fee can make the difference between a conversation that goes quiet and one that turns into fees on the board!" },
  { h: "Candidate Management", t: "Focus your search and networking time on candidates who fit live roles or have skills you know your clients hire for. Qualify their experience, motivation, salary expectations, location and availability so you know where you can genuinely place them. Before investing time in a detailed search or spec campaign, be clear on the role you’re filling, the clients you’ll approach and why they’re likely to be interested." },
];
const BEHAV1 = [
  { h: "Lead From the Front", t: "Your first responsibility as a Senior Business Manager is to set the standard through your own fees and performance. You already put the work in. The next step is to show, month after month, what that effort delivers. Take ownership of the decisions you make on your desk and be clear about what you’re changing when results fall short." },
  { h: "Play a Wider Role in Elevation", t: "You’re Elevation green, you’re on the bus and your loyalty is one of the things we value most about you. At SBM level, we want you working more closely with our managers and senior leaders, getting involved in what they’re working on and seeing first-hand how decisions are made across the Group. We also want your help bringing others with us. If you notice a colleague is wobbling or struggling to get on board, flag it early to Kelly or Steph so we can understand why and work out together how best to support them." },
  { h: "Use Your Judgement", t: "You know your South Yorkshire market and you’re well placed to spot changes before they show up in your fees. If job flow is slowing, a key client’s hiring plans are changing or something internally is making it harder to deliver, raise it with Kelly or Steph while there’s time to act. Tell us what you’re seeing and what you think would help, even if you haven’t got the full answer yet." },
];
const BEHAV2 = [
  { h: "Work Commercially Across the Group", t: "Build relationships with colleagues in other divisions and get out on joint client visits. When a client mentions a requirement elsewhere in their business, know who to bring in and explain why the introduction would benefit the client. Agree who’ll follow up and stay close enough to know whether it turns into a job. We want your reputation across the business to be a successful, commercial animal!!! Let’s start building it." },
  { h: "Develop Others", t: "Start sharing more of what you do well with the people around you. Talk a colleague through how you won a difficult piece of business, help them prepare for a negotiation or show them how you’d approach a client they’re struggling to get in front of. As your own billings become more consistent, build on that experience and work towards mentoring colleagues across Elevation." },
];
const AREAS = [
  { h: "Be More Selective With Your Time", t: "Your work ethic is one of your strengths. The next step is to be more selective about where that effort goes. Before investing another hour in a vacancy, a candidate search or a client who’s gone quiet, ask yourself “What am I trying to win here, and what tells me it’s going to result in a job or a fee on the board?” Unpick your strongest months. Look at which decisions led to fees, where persistence paid off and where moving on sooner would have freed you up for a better opportunity." },
  { h: "Strengthen Your Sales Writing & Negotiation", t: "Keep working with Steph on how you sell in writing and negotiate with clients. Bring real examples while they’re still live, whether that’s a candidate spec, a lead you’re following up, a proposal or a fee you’re being challenged on. Be clear on why the client should be interested, what you want them to do next and how you’ll respond if they push back. Follow up together on what actually happened. Those marginal gains count, and over time you’ll build your own judgement about which approach to take and when." },
  { h: "Build Towards Mentoring", t: "As your own fees become more consistent, start identifying what you could confidently teach someone else to do. Pick something you’ve made work repeatedly, talk a colleague through your approach, then let them try it and give them feedback. That’s the development step towards mentoring. It gives you the chance to learn how to bring out the best in someone else while building on what you’ve proven on your own desk." },
];
const PROCESS_LINES = "Target Duration: 12 months (January 2027 – December 2027)\nMonthly Reviews: Your progress towards these targets will be reviewed ongoingly by Kelly / Steph.";
const PROCESS = [
  { h: "Objectives:", t: "Since joining Elevation in January, you’ve shown what you’re capable of, with two months billing over £30,000. The focus for 2027 is to bring that ability through more consistently, so your performance across the year reflects the talent you have and the hard work you put into your desk. That means keeping BD a priority, building stronger client relationships across South Yorkshire and developing a pipeline that supports more consistent monthly billings." },
  { h: "The Review Process:", t: "At review, you’ll be expected to demonstrate consistent commercial activity and results across the 12 months. We’ll look at your personal billings, the opportunities you’ve generated through your own BD and the repeat business you’ve secured. We’ll also consider how you’ve responded when performance has dipped and how you’ve contributed to the wider team." },
  { h: "Senior Business Manager - Expectations:", t: "At SBM level, you’re expected to lead from the front and take ownership of the future performance of your desk. That includes keeping BD going when you’re busy delivering and spotting gaps in your pipeline early. We also expect you to speak up about any issues, worries or concerns you have with your desk, your market or the wider business. Your judgement matters, and raising things early gives us the opportunity to work through them together." },
];
const TABLES = [
  { h: "KPIs", col: "Average Weekly Number", rows: [
    { l: "BD Calls", v: "15 (moving closer to 18)" }, { l: "Candidate Calls", v: "50" }, { l: "Leads from Candidate Conversations", v: "5" },
    { l: "Tracker / LinkedIn Specs", v: "5 combined" }, { l: "Fill Rate", v: "65%" }] },
  { h: "Commercial Targets", col: "Target Number", rows: [
    { l: "Personal Billings", v: "£220k across 12 months" }, { l: "BD Jobs In (Your Desk)", v: "2 per month" },
    { l: "Drop Down / Cross Sell Jobs for the wider Group", v: "2 per month" }, { l: "Lead Conversions / Jobs in from Specs", v: "2 per month" },
    { l: "Develop competitor users into exclusive business for your desk", v: "10 across the duration of your targets" },
    { l: "% of your work that is self-generated", v: "50%" }] },
];

const page = (design, p) => ({ design, title: "", subtitle: "", body: "", pill: "", points: [], tables: [], size: "roomy", photo: designById(design).photo || "", pos: null, ...p });

// The Figma deck, page by page.
export const TARGETS_DEFAULT = {
  kind: "targets",
  started: false,
  division: "",
  person: "Sarah Larkin",
  period: "January 2027 - December 2027",
  pages: [
    page("cover", { title: "Promotional Targets", subtitle: "Senior Business Manager", body: "Sarah Larkin | Target Duration 12 months" }),
    page("process", { title: "The Process", body: PROCESS_LINES, points: PROCESS }),
    page("skills1", { title: "Key Skills of a Senior Business Manager", subtitle: "Operational", pill: "Page 1/2", points: OPER1, photo: "sbm-oper1" }),
    page("skills2", { pill: "Page 2/2", points: OPER2, photo: "sbm-oper2" }),
    page("skills1", { title: "Key Skills of a Senior Business Manager", subtitle: "Behavioural", pill: "Page 1/2", points: BEHAV1, photo: "sbm-behav1" }),
    page("skills2", { pill: "Page 2/2", points: BEHAV2, photo: "sbm-behav2" }),
    page("skills1", { title: "Your Areas of Development", points: AREAS, photo: "sbm-areas" }),
    page("table", { title: "Targets & KPIs", subtitle: "Senior Business Manager", tables: TABLES }),
  ],
};

// The example for the earlier template's "photo on the left, dark panel" design.
const EXPECT_EXAMPLE = page("expect", { title: "The Process", subtitle: "Expectations:", points: [{ h: "", t: "Type the expectations here, one point per box." }] });

// A new page of a design, filled with that design's example from the Figma to type over.
export function newPage(design) {
  const ex = TARGETS_DEFAULT.pages.find((p) => p.design === design) || (design === "expect" ? EXPECT_EXAMPLE : null);
  return clone(ex || page(design, {}));
}

export const MAX_PAGES = 20;
export const MAX_POINTS = 6;
export const MAX_TABLES = 2;
export const MAX_ROWS = 8;

const str = (v) => (v == null ? "" : String(v));
const clone = (x) => JSON.parse(JSON.stringify(x));

export function blankTargets() {
  return clone(TARGETS_DEFAULT);
}

// Documents made before pages could be added (fixed slides + sections) become pages.
function fromOld(o) {
  const pages = [
    page("cover", { title: o.title, subtitle: o.role, body: [o.person, o.duration].filter((x) => str(x).trim()).join(" | ") }),
    page("process", { title: "The Process", subtitle: "Objective:", body: o.objective, points: str(o.review).trim() ? [{ h: "Review Process:", t: o.review }] : [] }),
    page("expect", { title: "The Process", subtitle: o.expectHeading, points: (o.expectations || []).map((t) => ({ h: "", t })) }),
  ];
  (o.sections || []).forEach((s, si) => {
    const photos = si % 2 ? ["behav1-photo", "behav2-photo"] : ["oper1-photo", "oper2-photo"];
    const used = (s.pages || []).filter((pg) => (pg || []).length);
    used.forEach((pg, n) => {
      const pill = used.length > 1 ? `Page ${n + 1}/${used.length}` : "";
      pages.push(n === 0
        ? page("skills1", { title: o.skillsTitle, subtitle: s.name, pill, points: pg, size: s.style, photo: photos[0] })
        : page("skills2", { pill, points: pg, size: s.style, photo: photos[1] }));
    });
  });
  return { kind: "targets", person: o.person, period: o.period, pages };
}

export function normaliseTargets(input) {
  let src = input && typeof input === "object" ? input : null;
  if (src && !Array.isArray(src.pages) && (src.sections || src.objective != null)) src = fromOld(src);
  const d = { ...clone(TARGETS_DEFAULT), ...(src || {}) };
  d.kind = "targets";
  d.person = str(d.person);
  d.started = !!d.started;
  d.division = DIVISIONS.includes(d.division) ? d.division : "";
  d.period = str(d.period);
  d.pages = (Array.isArray(d.pages) ? d.pages : []).slice(0, MAX_PAGES).map((p) => {
    const design = designById(p && p.design).id;
    return {
      design,
      title: str(p && p.title),
      subtitle: str(p && p.subtitle),
      body: str(p && p.body),
      pill: str(p && p.pill),
      points: (Array.isArray(p && p.points) ? p.points : []).slice(0, MAX_POINTS).map((it) => ({ h: str(it && it.h), t: str(it && it.t) })),
      tables: (Array.isArray(p && p.tables) ? p.tables : []).slice(0, MAX_TABLES).map((t) => ({
        h: str(t && t.h), col: str(t && t.col),
        rows: (Array.isArray(t && t.rows) ? t.rows : []).slice(0, MAX_ROWS).map((r) => ({ l: str(r && r.l), v: str(r && r.v) })),
      })),
      size: p && p.size === "compact" ? "compact" : "roomy",
      photo: validPhoto(p && p.photo) ? p.photo : designById(design).photo || "",
      pos: p && p.pos && typeof p.pos.x === "number" && typeof p.pos.y === "number" ? { x: Math.max(0, Math.min(100, p.pos.x)), y: Math.max(0, Math.min(100, p.pos.y)) } : null,
    };
  });
  return d;
}

export const targetsFileName = (d) => {
  const cover = (d.pages || []).find((p) => p.design === "cover");
  const title = (cover && cover.title) || "Promotional Targets";
  return `${[title, d.person].filter((x) => String(x || "").trim()).join(" - ").replace(/[\\/:*?"<>|]+/g, "").trim() || "Promotional Targets"}.pdf`;
};
