import { siteOrigin } from "../../../../lib/server/origin";
import { ImageResponse } from "next/og";
import { getDesign, slideCount, photoSlides, jobCount, mapCount } from "../../../../lib/designs";
import imageSize from "image-size";
import { randomPhoto, photoPool, headshotFor } from "../../../../lib/photos";
import { fileName, formatSalary } from "../../../../lib/text";
import { isStockPhoto } from "../../../../lib/stock";
import renderJobAd from "../../../../lib/render/job-ad";
import { Cover, TextSlide, ContactSlide } from "../../../../lib/render/job-slides";
import { CandidateCover, AboutCandidate } from "../../../../lib/render/candidate";
import { LiveRoles, Statement, Testimonial } from "../../../../lib/render/social";
import { MapCover26, MapSlide26 } from "../../../../lib/render/hiringmap26";
import { RoleList26, Statement26, Review26, StandardAd26 } from "../../../../lib/render/social26";
import { JobAd26, JobCover26, JobText26, Ideal26, Contact26, CandidateAd26, AboutCandidate26 } from "../../../../lib/render/jobs26";
import { ReasonsCover26, ReasonSlide26, ReasonsEnd26, CandidatesCover26, CandidateSlide26, CandidatesEnd26, VacanciesCover26, VacancyJob26, VacanciesEnd26 } from "../../../../lib/render/carousels26";

// "Green" -> "green"; anything unexpected falls back to the first colourway.
const pickVariant = (v, allowed) => {
  const k = String(v || "").trim().toLowerCase();
  return allowed.includes(k) ? k : allowed[0];
};

import { readFile } from "node:fs/promises";
import path from "node:path";

// Node.js runtime, not edge: the four Area font files take the renderer past
// Vercel's 1 MB edge-function limit. next.config.js makes sure app/fonts is
// shipped with this function.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean26 = (s) => String(s || "").trim();

// Each renderer gets the form values, the slide number and the resolved
// asset addresses, and returns the JSX for that one slide.
const RENDERERS = {
  // 2026 rebrand (Brand System Figma → Social Designs → Job Adverts).
  "job-ad": (v, a) => <JobAd26 v={v} photo={a.photo} a={a} />,

  "job-ideal": (v, a) =>
    a.slide === 0
      ? <JobCover26 v={v} photo={a.photo} a={a} slides={2} />
      : <Ideal26 v={v} photo={a.photo} a={a} index={1} slides={2} />,

  "job-carousel": (v, a) => {
    if (a.slide === 0) return <JobCover26 v={v} photo={a.photo} a={a} slides={4} />;
    if (a.slide === 1) return <JobText26 heading="About the role" body={v.about} photo={a.photo} a={a} index={1} slides={4} />;
    if (a.slide === 2) return <JobText26 heading="Package" body={v.package} photo={a.photo} a={a} index={2} slides={4} />;
    const hs = headshotFor(v.consultant);
    return <Contact26 v={v} headshot={hs ? a.origin + hs : ""} a={a} index={3} slides={4} />;
  },

  "candidate-ad": (v, a) => <CandidateAd26 v={v} photo={a.photo} a={a} slides={1} />,

  "candidate-about": (v, a) => {
    if (a.slide === 0) return <CandidateAd26 v={v} photo={a.photo} a={a} slides={2} />;
    const hs = headshotFor(v.consultant);
    return <AboutCandidate26 v={v} photo={a.photo} headshot={hs ? a.origin + hs : ""} a={a} index={1} slides={2} />;
  },

  // 2026 rebrand: Role List, Statement Graphic and Google Reviews.
  "live-roles": (v, a) => <RoleList26 v={v} a={a} />,

  statement: (v, a) => <Statement26 v={v} a={a} />,

  "standard-ad": (v, a) => <StandardAd26 v={v} a={a} />,

  "hiring-map": (v, a) => {
    const slides = mapCount(v) + 1;
    return a.slide === 0 ? <MapCover26 v={v} a={a} slides={slides} /> : <MapSlide26 v={v} n={a.slide} a={a} slides={slides} />;
  },

  testimonial: (v, a) => <Review26 v={v} a={a} slide={a.slide} slides={clean26(v.quote2) ? 2 : 1} />,

  reasons: (v, a) => {
    if (a.slide === 0) return <ReasonsCover26 v={v} a={a} slides={5} />;
    if (a.slide === 4) {
      const hs = headshotFor(v.consultant);
      return <ReasonsEnd26 v={v} headshot={hs ? a.origin + hs : ""} a={a} slides={5} />;
    }
    return <ReasonSlide26 v={v} n={a.slide} photo={a.photo} a={a} slides={5} />;
  },

  "candidates-week": (v, a) => {
    if (a.slide === 0) return <CandidatesCover26 v={v} a={a} slides={5} />;
    if (a.slide === 4) {
      const hs = headshotFor(v.consultant);
      return <CandidatesEnd26 v={v} headshot={hs ? a.origin + hs : ""} a={a} slides={5} />;
    }
    return <CandidateSlide26 v={v} n={a.slide} photo={a.photo} a={a} slides={5} />;
  },

  vacancies: (v, a) => {
    const jobs = jobCount(v);
    const slides = jobs + 2;
    if (a.slide === 0) return <VacanciesCover26 v={v} a={a} slides={slides} />;
    if (a.slide > jobs) return <VacanciesEnd26 v={v} a={a} slides={slides} />;
    const g = (k) => String(v[`j${a.slide}_${k}`] || "").trim();
    const job = { division: g("division"), title: g("title"), location: g("location"),
      salaryText: formatSalary(v, `j${a.slide}_salary`) };
    return <VacancyJob26 job={job} n={a.slide} photo={a.photo} a={a} slides={slides} />;
  },
};

// Area Normal, as used in the Figma templates. Read once per server instance.
//   Light 300: statement text          Medium 500: body copy, bullets
//   Regular 400: testimonial body      Bold 700: headings, details, names
//   SemiBold 600: LinkedIn Job Ad      ExtraBold 800: testimonial headline
//   Black 900: cover titles
const FONT_FILES = [
  ["Area-Light.otf", 300], ["Area-Regular.otf", 400], ["Area-Medium.otf", 500], ["Area-SemiBold.otf", 600],
  ["Area-Bold.otf", 700], ["Area-ExtraBold.otf", 800], ["Area-Black.otf", 900],
];
// Google Sans Flex for the 2026 designs ("GSF"): fixed-weight copies of the variable font
// (public/letterhead/GoogleSansFlex.woff2), made with fontTools as the renderer can't read woff2.
// Three optical sizes, as Figma sets them by text size: "GSF" (small text, opsz 18), "GSF Mid"
// (30-40px, opsz 36) and "GSF Display" (big headings, opsz 96).
const GSF_FILES = [
  ["GSF", "GoogleSansFlex-Regular.ttf", 400], ["GSF", "GoogleSansFlex-Medium.ttf", 500], ["GSF", "GoogleSansFlex-SemiBold.ttf", 600], ["GSF", "GoogleSansFlex-Bold.ttf", 700],
  ["GSF Mid", "GoogleSansFlexMid-Regular.ttf", 400], ["GSF Mid", "GoogleSansFlexMid-Medium.ttf", 500], ["GSF Mid", "GoogleSansFlexMid-Bold.ttf", 700],
  ["GSF", "GoogleSansFlex-Italic.ttf", 400, "italic"],
  ["GSF Display", "GoogleSansFlexDisplay-Regular.ttf", 400], ["GSF Display", "GoogleSansFlexDisplay-Medium.ttf", 500], ["GSF Display", "GoogleSansFlexDisplay-Bold.ttf", 700],
];
let fontsPromise;
function loadFonts() {
  if (!fontsPromise) {
    const dir = path.join(process.cwd(), "app", "fonts");
    fontsPromise = Promise.all([
      ...FONT_FILES.map(async ([f, weight]) => ({ name: "Area", data: await readFile(path.join(dir, f)), weight, style: "normal" })),
      ...GSF_FILES.map(async ([name, f, weight, style = "normal"]) => ({ name, data: await readFile(path.join(dir, f)), weight, style })),
    ]).catch((e) => { fontsPromise = null; throw e; });
  }
  return fontsPromise;
}

export async function GET(req, { params }) {
  const design = getDesign(params.id);
  const render = RENDERERS[params.id];
  if (!design || !render) return new Response("Unknown design", { status: 404 });

  const { searchParams } = new URL(req.url);
  const origin = siteOrigin(req);
  const isSample = searchParams.get("sample") === "1";
  const values = isSample ? { ...design.sample } : Object.fromEntries(searchParams.entries());
  values.salaryText = formatSalary(values, "salary");
  const count = slideCount(design, values);
  const slide = Math.max(0, Math.min(count - 1, parseInt(searchParams.get("slide") || "0", 10) || 0));

  // Only our own photo files, or a Pixabay stock photo, can be used — never any other address.
  let photo = "";
  let stock = false;
  if (photoSlides(design, values).includes(slide)) {
    const set = design.photoSet || design.id;
    const asked = searchParams.get("photo") || "";
    let path;
    if (design.stock && isStockPhoto(asked)) { stock = true; path = asked; }
    else if (asked.startsWith("/designs/") && !asked.includes("..")) path = asked;
    // The home-screen preview always uses the first photo, so the card is steady.
    // The home-screen card shows the Figma's own example photo for that slide, when it has one.
    else if (isSample && design.samplePhotos && design.samplePhotos[slide]) path = design.samplePhotos[slide];
    else if (isSample) {
      const pool = photoPool(set, values.division);
      // Cover uses the chosen sample photo; later slides step through the pool.
      path = slide === 0
        ? pool.find((x) => design.samplePhoto && x.endsWith("/" + design.samplePhoto)) || pool[0]
        : pool[(slide * 11) % pool.length];
    }
    else path = randomPhoto(set, values.division);
    photo = path ? origin + path : "";
  }

  const fonts = await loadFonts();

  // Where the photo sits in a part-slide photo band, from dragging it in the editor (0-100 each way).
  const num = (k) => { const n = parseFloat(searchParams.get(k)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 50; };
  let pos = null;
  if (photo && design.photoFrames && design.photoFrames[slide] && (searchParams.has("px") || searchParams.has("py"))) {
    try {
      const r = await fetch(photo, { headers: { cookie: req.headers.get("cookie") || "" } });
      const { width, height } = imageSize(Buffer.from(await r.arrayBuffer()));
      if (width && height) pos = { x: num("px"), y: num("py"), w: width, h: height };
    } catch { /* fall back to a centred photo */ }
  }

  const jsx = render(values, { photo, stock, slide, origin, pos, asset: (p) => `${origin}/designs/${p}${p.startsWith("rb26/") ? "?v=2" : ""}` });
  const base = fileName(values.title || design.title, "png").replace(/\.png$/, "");

  return new ImageResponse(jsx, {
    width: design.width,
    height: design.height,
    fonts,
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="${base}${count > 1 ? "-" + (slide + 1) : ""}.png"`,
      "Cache-Control": isSample ? "public, max-age=300" : "no-store",
    },
  });
}
