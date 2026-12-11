// ---- The designs offered on the home screen --------------------------------
// One entry per design. The editor builds its form from `fields`, and the
// home-screen preview is drawn from `sample`, so a new design needs an entry
// here plus a renderer in app/api/render/[id]/route.js.
//
// `slide` on a field says which slide it appears on, so the preview jumps to
// that slide while someone is typing in it.
import { DIVISIONS, CONTRACT_TYPES } from "./brand";

const JOB_FIELDS = [
  { key: "division", label: "Division", type: "select", options: DIVISIONS, placeholder: "Select a division", slide: 0 },
  { key: "title", label: "Job title", type: "text", placeholder: "e.g. Recruitment & HR Advisor", max: 45, slide: 0 },
  { key: "location", label: "Location", type: "text", placeholder: "e.g. Driffield", max: 30, slide: 0 },
  { key: "salary", label: "Salary", type: "salary", slide: 0 },
  { key: "contract", label: "Contract type", type: "select", options: CONTRACT_TYPES, placeholder: "Permanent (not shown)", optional: true, slide: 0 },
];

// The examples on the home-screen cards: the wording and photos from the Brand System Figma.
const JOB_SAMPLE = {
  division: "Senior Finance",
  title: "Interim M&A Project Lead",
  location: "Sheffield",
  salaryType: "annual", salaryFrom: "90000", salaryTo: "95000",
  contract: "Contract",
};
const S = "/designs/rb26/samples/";

const CANDIDATE_FIELDS = [
  { key: "pill", label: "Green label", type: "text", max: 30, slide: 0, placeholder: "Brand New Candidate", default: "Brand New Candidate",
    hint: "e.g. Brand New Candidate, or Brand New Candidates for a candidates of the week post." },
  { key: "title", label: "Candidate job title", type: "text", placeholder: "e.g. Senior Mechanical Engineer (Manager)", max: 50, slide: 0 },
  { key: "details", label: "Details line", type: "text", placeholder: "e.g. Chesterfield | Heavy Engineering", max: 45, slide: 0 },
];

const CANDIDATE_SAMPLE = {
  pill: "Brand New Candidate",
  title: "Skilled Warehouse Operative",
  details: "Strong background within Manufacturing | Sheffield",
  about: "£250k → £1m EBITDA\nM&A | MBO | Business Sale\nAvailable Shortly",
};

export const DESIGNS = [
  {
    id: "job-ad",
    stock: true, // consultants can search Pixabay for the photo slides
    samplePhotos: [S + "job-ad.jpg"], // the Figma example photo, home-screen card only
    title: "LinkedIn Job Ad",
    blurb: "Photo with the job title, location and salary on a dark texture.",
    width: 1080,
    height: 1350,
    slides: 1,
    photo: true,
    photoSet: "job-cover",
    fields: [
      ...JOB_FIELDS,
      { key: "variant", label: "Style", type: "select", options: ["Grey", "Green line", "Dark"], default: "Grey", slide: 0 },
    ],
    sample: { ...JOB_SAMPLE, contract: "Hybrid", variant: "Dark" },
  },
  {
    id: "standard-ad",
    title: "Standard Ad",
    blurb: "No photo: the division, job title and details on a brand background. Just fill in the text.",
    width: 1080,
    height: 1350,
    slides: 1,
    photo: false,
    fields: [
      ...JOB_FIELDS,
      { key: "extra", label: "Extra line", type: "text", max: 70, slide: 0, optional: true,
        placeholder: "e.g. Immediate start, or Apply by Friday 19th December", hint: "Shows under the salary, contract and location line." },
      { key: "variant", label: "Style", type: "select", options: ["Green line", "Light", "Grey", "Dark"], default: "Green line", slide: 0 },
    ],
    sample: { division: "People & Culture", title: "Compensation Specialist", location: "Remote",
      salaryType: "annual", salaryFrom: "75000", contract: "Contract", variant: "Green line" },
  },
  {
    id: "job-ideal",
    stock: true, // consultants can search Pixabay for the photo slides
    samplePhotos: [S + "office-floor.jpg", S + "laptop.jpg"],
    title: "Job Ad + Ideal Candidate",
    blurb: "Job ad cover, then a slide describing the ideal candidate.",
    width: 1080,
    height: 1350,
    slides: 2,
    photo: true,
    photoSlides: [0, 1], // both slides have a photo
    photoSet: "job-cover",
    fields: [
      ...JOB_FIELDS,
      { key: "ideal", label: "The Ideal Candidate", type: "textarea", rows: 5, maxLines: 6, max: 90, slide: 1,
        hint: "One point per line, up to 6.", placeholder: "Recruitment or HR experience\nConfident with stakeholders\nFull UK driving licence" },
    ],
    sample: { ...JOB_SAMPLE, contract: "Hybrid", ideal: "Qualified accountant (ACA, ACCA or CIMA)\nM&A or transaction services experience\nConfident with board-level stakeholders" },
  },
  {
    id: "job-carousel",
    stock: true, // consultants can search Pixabay for the photo slides
    samplePhotos: [S + "office-floor-2.jpg", S + "about-role.jpg", S + "package.jpg"],
    title: "Job Ad Carousel – All Details",
    blurb: "Cover, About the Role, Package and a contact slide.",
    width: 1080,
    height: 1350,
    slides: 4,
    photo: true,
    photoSlides: [0, 1, 2], // cover, About the role and Package have photos
    photoSet: "job-cover",
    fields: [
      ...JOB_FIELDS,
      { key: "about", label: "About the role", type: "textarea", rows: 6, maxLines: 6, max: 120, slide: 1,
        hint: "A short paragraph, or one point per line (up to 6).", placeholder: "Plans to double plots by 2028\nJoin a legal team growing as fast as the business" },
      { key: "package", label: "Package", type: "textarea", rows: 6, maxLines: 6, max: 120, slide: 2,
        hint: "A short paragraph, or one point per line (up to 6).", placeholder: "£45k - £55k salary\nCompany car or allowance\n27 days holiday + bank holidays" },
      { key: "question", label: "Closing heading", type: "textarea", rows: 2, max: 60, slide: 3,
        hint: "Leave empty for “Interested in the role?”. The first word is green.", placeholder: "Interested in the role?" },
      { key: "consultant", label: "Consultant", type: "consultant", slide: 3, placeholder: "Select a consultant" },
      { key: "phone", label: "Phone number", type: "text", max: 20, slide: 3, placeholder: "e.g. 07511 874 664" },
    ],
    sample: {
      ...JOB_SAMPLE,
      contract: "Hybrid",
      about: "Lead the finance workstream on a live acquisition, from due diligence through to integration, working closely with the CFO and the deal team.",
      package: "£90,000 - £95,000\nHybrid working from Sheffield\n6-month interim contract",
      question: "Interested in the role?",
      consultant: "Sarah Larkin",
      phone: "07511 874 664",
    },
  },
  {
    id: "candidate-ad",
    stock: true, // consultants can search Pixabay for the photo slides
    samplePhotos: [S + "warehouse.jpg"],
    title: "Candidate Ad – 1 Page",
    blurb: "Brand new candidate: photo, their job title and a short details line.",
    width: 1080,
    height: 1350,
    slides: 1,
    photo: true,
    photoSet: "job-cover",
    fields: CANDIDATE_FIELDS,
    sample: CANDIDATE_SAMPLE,
  },
  {
    id: "candidate-about",
    stock: true, // consultants can search Pixabay for the photo slides
    samplePhotos: [S + "office-floor.jpg", S + "candidate-desk.jpg"],
    title: "Candidate Ad + About",
    blurb: "Candidate cover, then a page about them over a photo.",
    width: 1080,
    height: 1350,
    slides: 2,
    photo: true,
    photoSlides: [0, 1], // both slides have a photo
    photoSet: "job-cover",
    fields: [
      ...CANDIDATE_FIELDS,
      { key: "about", label: "About the Candidate", type: "textarea", rows: 6, maxLines: 6, max: 55, slide: 1,
        hint: "One point per line, up to 6.", placeholder: "£250k → £1m EBITDA\nM&A | MBO | Business Sale\nAvailable Shortly" },
      { key: "consultant", label: "Consultant", type: "consultant", slide: 1, optional: true, placeholder: "Select a consultant (optional)" },
      { key: "phone", label: "Phone number", type: "text", max: 20, slide: 1, optional: true, placeholder: "e.g. 07702 910 273 (optional)" },
    ],
    sample: { ...CANDIDATE_SAMPLE, pill: "Brand New Candidate", title: "Finance Director", details: "Big 4 trained | Board Level" },
  },
  {
    id: "live-roles",
    title: "Role List",
    blurb: "A division label, “Current Roles.” and up to 10 roles with their locations. White or black.",
    width: 1080,
    height: 1350,
    slides: 1,
    fields: [
      { key: "variant", label: "Style", type: "select", options: ["White", "Black"], default: "White" },
      { key: "heading", label: "Division (green label)", type: "text", max: 32, optional: true, placeholder: "e.g. Senior Finance" },
      { key: "title", label: "Heading", type: "text", max: 30, optional: true, placeholder: "Current Roles" },
      { key: "roles", label: "Roles", type: "textarea", rows: 10, maxLines: 10, max: 55,
        hint: "One role per line, as Role | Location.",
        placeholder: "Lead Design Engineer | Sheffield\nProject Manager | Doncaster\nCAD Technician | Rotherham" },
    ],
    sample: {
      variant: "White",
      heading: "Senior Finance",
      title: "Current Roles",
      roles: "Financial Controller | Sheffield\nFP&A Manager | Leeds\nInterim M&A Project Lead | Sheffield",
    },
  },
  {
    id: "statement",
    title: "Statement Graphic",
    blurb: "One bold statement and a supporting line, on one of four backgrounds.",
    width: 1080,
    height: 1350,
    slides: 1,
    fields: [
      { key: "variant", label: "Style", type: "select", options: ["Green line", "Light", "Grey", "Dark"], default: "Green line" },
      { key: "statement", label: "Statement", type: "textarea", rows: 3, max: 110,
        hint: "Wrap words in *asterisks* to make them green. A green full stop is added for you.",
        placeholder: "e.g. Leadership appointments are too important to leave to chance" },
      { key: "subline", label: "Supporting line", type: "text", max: 70, optional: true,
        placeholder: "e.g. Leadership & Executive Search across the North." },
    ],
    sample: {
      variant: "Green line",
      statement: "*Leadership appointments* matter",
      subline: "Leadership & Executive Search across the North.",
    },
  },
  {
    id: "testimonial",
    title: "Google Review",
    blurb: "A five-star Google review in a glass card, on one or two slides.",
    width: 1080,
    height: 1350,
    slides: (v) => (String((v && v.quote2) || "").trim() ? 2 : 1),
    fields: [
      { key: "variant", label: "Style", type: "select", options: ["Green line", "Light", "Speckled", "Grey"], default: "Green line" },
      { key: "headline", label: "Headline", type: "text", max: 70, optional: true,
        placeholder: "e.g. Excellent service from Charlotte at Elevation." },
      { key: "quote", label: "Review", type: "textarea", rows: 8, max: 600, slide: 0,
        hint: "Start a new line for a new paragraph.", placeholder: "Paste the review here" },
      { key: "name", label: "Reviewer", type: "text", max: 40, optional: true, slide: 0, placeholder: "e.g. Candidate | Jolene" },
      { key: "quote2", label: "Rest of the review (second slide)", type: "textarea", rows: 8, max: 900, optional: true, slide: 1,
        hint: "For long reviews: anything here goes on a second slide." },
    ],
    sample: {
      variant: "Green line",
      headline: "Fantastic guidance and encouragement throughout.",
      quote: "Demi has been wonderful from our very first conversation right through to the interview stage. The support, guidance and encouragement throughout have been truly appreciated, and I couldn’t have asked for a better experience. I would happily recommend Demi to anyone. Thank you so much for all your help and support!",
      name: "Candidate | Jolene",
    },
  },
];

// ---- 5 Reasons Carousel (Figma 2:401 .. 2:242) -----------------------------
const REASON_SAMPLE = [
  ["Access to more candidates", "We have networks of skilled workers who may not be actively looking at job boards but are open to the right opportunity."],
  ["Faster hiring", "Instead of spending weeks sorting through applications, we can quickly identify and introduce suitable candidates."],
  ["We understand the market", "Whether you're looking for Welders, CNC Machinists, Quality Inspectors, FLT Drivers or General Operatives we know the skills and experience to look for."],
  ["Less hassle for your team", "From advertising and screening to arranging interviews, we take care of the time-consuming parts of the hiring process."],
  ["Better quality hires", "Candidates are pre-screened and assessed before they're put forward so you're meeting people who can do the job."],
];

DESIGNS.push({
  id: "reasons",
  stock: true, // consultants can search Pixabay for the photo slides
  samplePhotos: [null, S + "office-floor.jpg", S + "laptop.jpg", S + "about-role.jpg"],
  title: "3 Reasons Carousel",
  blurb: "A cover, three reasons on photo slides, then “Need help filling a role?” with your contact details.",
  width: 1080,
  height: 1350,
  slides: 5,
  photo: true,
  photoSet: "job-cover",
  photoSlides: [1, 2, 3], // one photo per reason
  fields: [
    { key: "question", label: "Cover title", type: "textarea", rows: 2, max: 50, slide: 0,
      hint: "Wrap words in *asterisks* to make them green.", placeholder: "e.g. *3 Reasons* to use an agency" },
    { key: "subheader", label: "Sub header", type: "text", max: 60, slide: 0, optional: true,
      placeholder: "e.g. For skilled shop floor hiring" },
    ...REASON_SAMPLE.slice(0, 3).flatMap(([t, p], i) => [
      { key: `h${i + 1}`, label: `Reason ${i + 1}`, type: "heading", slide: i + 1 },
      { key: `r${i + 1}`, label: "Title", type: "text", max: 32, slide: i + 1, placeholder: `e.g. ${t}` },
      { key: `r${i + 1}text`, label: "Paragraph", type: "textarea", rows: 3, max: 200, slide: i + 1, placeholder: `e.g. ${p}` },
    ]),
    { key: "hEnd", label: "Closing slide", type: "heading", slide: 4 },
    { key: "closing", label: "Closing question", type: "text", max: 45, slide: 4, placeholder: "Need help filling a role?" },
    { key: "consultant", label: "Consultant", type: "consultant", slide: 4, placeholder: "Select a consultant" },
    { key: "phone", label: "Phone number", type: "text", max: 20, slide: 4, placeholder: "e.g. 07511 874 664" },
  ],
  sample: {
    question: "*3 Reasons* to use a recruitment agency",
    subheader: "For skilled shop floor hiring",
    ...Object.fromEntries(REASON_SAMPLE.slice(0, 3).flatMap(([t, p], i) => [[`r${i + 1}`, t], [`r${i + 1}text`, p]])),
    closing: "Need help filling a role?",
    consultant: "Sarah Larkin", phone: "07511 874 664",
  },
});

// ---- Candidates of the Week Carousel (Figma 727:54) --------------------------
const CANDIDATE_WEEK_SAMPLE = [
  ["Office Administrator", "5 years’ experience in busy offices\nConfident with Microsoft Office and CRM systems\nAvailable immediately"],
  ["Customer Service Advisor", "Strong telephone and email skills\nExperience handling complaints\nLooking for full-time hours"],
  ["Receptionist", "Front-of-house experience in professional services\nFriendly and well presented\nCan start on one week’s notice"],
];
DESIGNS.push({
  id: "candidates-week",
  stock: true,
  samplePhotos: [null, S + "candidate-desk.jpg", S + "office-floor-2.jpg", S + "laptop.jpg"],
  title: "Candidates of the Week Carousel",
  blurb: "A cover, three candidates with key points on photo slides, then “Let’s Talk.” with your contact details.",
  width: 1080,
  height: 1350,
  slides: 5,
  photo: true,
  photoSet: "job-cover",
  photoSlides: [1, 2, 3],
  fields: [
    { key: "division", label: "Division", type: "select", options: DIVISIONS, placeholder: "Select a division", slide: 0, optional: true },
    { key: "title", label: "Cover title", type: "text", max: 40, slide: 0, placeholder: "Candidates of The Week" },
    { key: "intro", label: "Cover text", type: "textarea", rows: 2, max: 120, slide: 0, optional: true,
      placeholder: "e.g. Three great people ready to start now. Swipe to meet them." },
    ...CANDIDATE_WEEK_SAMPLE.flatMap(([t, p], i) => [
      { key: `ch${i + 1}`, label: `Candidate ${i + 1}`, type: "heading", slide: i + 1 },
      { key: `c${i + 1}`, label: "Job title", type: "text", max: 40, slide: i + 1, placeholder: `e.g. ${t}` },
      { key: `c${i + 1}points`, label: "Key points", type: "textarea", rows: 4, max: 300, slide: i + 1,
        hint: "One point per line (up to 6).", placeholder: p.split("\n")[0] },
    ]),
    { key: "hEnd", label: "Closing slide", type: "heading", slide: 4 },
    { key: "closing", label: "Closing heading", type: "text", max: 30, slide: 4, placeholder: "Lets Talk" },
    { key: "closingText", label: "Closing text", type: "textarea", rows: 2, max: 140, slide: 4, optional: true,
      placeholder: "e.g. Interested in any of these candidates? Get in touch today." },
    { key: "consultant", label: "Consultant", type: "consultant", slide: 4, placeholder: "Select a consultant" },
    { key: "phone", label: "Phone number", type: "text", max: 20, slide: 4, placeholder: "e.g. 07511 874 664" },
  ],
  sample: {
    division: "Business Support", title: "Candidates of The Week",
    intro: "Three great people ready to start now. Swipe to meet them.",
    ...Object.fromEntries(CANDIDATE_WEEK_SAMPLE.flatMap(([t, p], i) => [[`c${i + 1}`, t], [`c${i + 1}points`, p]])),
    closing: "Lets Talk", closingText: "Interested in any of these candidates? Get in touch today.",
    consultant: "Sarah Larkin", phone: "07511 874 664",
  },
});

// ---- Multi Vacancy Carousel (Figma 3:1310 .. 3:1011) ------------------------
// Cover, one slide per job (1 to 7), end slide. The cover and end slide are
// fixed brand slides; consultants only fill in the jobs.
export const MAX_JOBS = 7;
export const jobCount = (v) => Math.max(1, Math.min(MAX_JOBS, parseInt((v && v.jobs) || "3", 10) || 3));

const jobFields = (i) => {
  const when = (v) => jobCount(v) >= i;
  const p = `j${i}_`;
  return [
    { key: `${p}h`, label: `Job ${i}`, type: "heading", slide: i, when },
    { key: `${p}division`, label: "Division", type: "select", options: DIVISIONS, placeholder: "Select a division", slide: i, when },
    { key: `${p}title`, label: "Job title", type: "text", max: 45, slide: i, when, placeholder: "e.g. Senior Production Planner" },
    { key: `${p}location`, label: "Location", type: "text", max: 30, slide: i, when, placeholder: "e.g. Gainsborough" },
    { key: `${p}salary`, label: "Salary", type: "salary", slide: i, when },
  ];
};

DESIGNS.push({
  id: "vacancies",
  stock: true, // consultants can search Pixabay for the photo slides
  samplePhotos: [null, S + "office-floor-2.jpg", S + "warehouse.jpg", S + "about-role.jpg"],
  title: "Multi Vacancy Carousel",
  blurb: "Up to 7 jobs, one per photo slide, between a “New Roles Available.” cover and an end slide.",
  slidesLabel: "3 to 9 slides",
  width: 1080,
  height: 1350,
  slides: (v) => jobCount(v) + 2,
  photo: true,
  photoSet: "job-cover",
  photoSlides: (v) => Array.from({ length: jobCount(v) }, (_, n) => n + 1), // every job slide
  fields: [
    { key: "jobs", label: "Number of jobs", type: "select", options: ["1", "2", "3", "4", "5", "6", "7"], default: "3",
      hint: "Each job gets its own slide." },
    ...Array.from({ length: MAX_JOBS }, (_, i) => jobFields(i + 1)).flat(),
  ],
  sample: {
    jobs: "3",
    j1_division: "Technology & Transformation", j1_title: "ERP Project Manager", j1_location: "Midlands", j1_salaryType: "annual", j1_salaryFrom: "70000",
    j2_division: "Engineering", j2_title: "Maintenance Engineer", j2_location: "Hull", j2_salaryType: "hourly", j2_salaryRate: "18.50",
    j3_division: "People & Culture", j3_title: "Recruitment Advisor", j3_location: "Driffield", j3_salaryType: "annual", j3_salaryFrom: "30000", j3_salaryTo: "35000",
  },
});

// ---- The Hiring Map (Figma 618:560) -----------------------------------------------------------------
// A cover, then up to 8 map slides. Each map slide lists roles (one per line: Location | Job title | Salary);
// roles at the same location share a numbered pin on a map of that area.
export const MAX_MAPS = 8;
export const mapCount = (v) => Math.max(1, Math.min(MAX_MAPS, parseInt((v && v.maps) || "2", 10) || 2));
const mapFields = (i) => {
  const when = (v) => mapCount(v) >= i;
  return [
    { key: `mh${i}`, label: `Map ${i}`, type: "heading", slide: i, when },
    { key: `m${i}heading`, label: "Sector", type: "text", max: 32, slide: i, when, placeholder: "e.g. Manufacturing & Engineering" },
    { key: `m${i}roles`, label: "Roles", type: "pins", unit: "roles", rows: 6, maxLines: 11, max: 90, slide: i, when,
      placeholder: "Sheffield | Area Sales Manager | £50,000\nLeeds | Field Sales Representative | £40,000\nRemote | Export Manager | £40,000",
      hint: "One role per line: Location | Job title | Salary (up to 11). Roles in the same place share a pin. Remote, National or Nationwide go in the corner." },
  ];
};
DESIGNS.push({
  id: "hiring-map",
  hidden: true, // taken off the home screen for now (11 Dec); set false to bring it back
  title: "Hiring Map Carousel",
  blurb: "A cover, then a map of your area per sector with the roles listed and numbered pins where they are.",
  slidesLabel: "2 to 9 slides",
  width: 1080,
  height: 1350,
  slides: (v) => mapCount(v) + 1,
  photo: false,
  fields: [
    { key: "coverTitle", label: "Cover title", type: "text", max: 30, slide: 0, placeholder: "*The Hiring* Map",
      hint: "Wrap words in *asterisks* to make them green." },
    { key: "coverLine", label: "Cover line", type: "text", max: 60, slide: 0, placeholder: "e.g. Active Sales roles in the United Kingdom" },
    { key: "area", label: "Area for the map", type: "text", max: 40, slide: 1, default: "United Kingdom",
      hint: "A country, region, county or town, e.g. United Kingdom, Yorkshire, Lincolnshire, Sheffield." },
    { key: "mapView", label: "Map view", type: "select", options: ["Fit to the pins", "Whole area"], default: "Fit to the pins", slide: 1,
      hint: "Fit to the pins zooms in on where the roles are; Whole area shows all of the area above." },
    { key: "maps", label: "Number of map slides", type: "select", options: ["1", "2", "3", "4", "5", "6", "7", "8"], default: "2", slide: 1,
      hint: "One slide per sector." },
    ...Array.from({ length: MAX_MAPS }, (_, i) => mapFields(i + 1)).flat(),
  ],
  sample: {
    coverTitle: "*The Hiring* Map", coverLine: "Active Sales roles in the United Kingdom", area: "United Kingdom", mapView: "Fit to the pins", maps: "2",
    m1heading: "Retail & FMCG",
    m1roles: "Remote | National Account Manager | £75,000\nScunthorpe | Store Manager | £33,000\nLeeds | Senior Key Account Manager | £45,000",
    m2heading: "Manufacturing & Engineering",
    m2roles: ["Remote | National Account Manager | £55,000", "North West | Business Account Manager | £42,000", "North East | Business Account Manager | £42,000",
      "Doncaster | Business Development Executive | £35,000", "Rotherham | Field Sales Representative | £40,000", "The South | Area Sales Manager | £50,000",
      "Sheffield | Technical Sales Engineer | £35,000", "The Midlands | Business Development Manager | £55,000", "Sheffield | Export Manager | £40,000"].join("\n"),
  },
});

// Slides whose photo only fills part of the slide (the photo band at the top). On these the
// editor lets people drag the photo to choose which part shows, as in proposals.
const TOP_BAND = { w: 1080, h: 647 };
for (const d of DESIGNS) {
  if (["job-ad", "job-ideal", "job-carousel", "candidate-ad", "candidate-about"].includes(d.id)) d.photoFrames = { 0: TOP_BAND };
}

export function getDesign(id) {
  return DESIGNS.find((d) => d.id === id) || null;
}

// Slide count and photo slides can depend on the form (e.g. number of jobs).
export const slideCount = (d, v = {}) => (typeof d.slides === "function" ? d.slides(v) : d.slides);
export const photoSlides = (d, v = {}) =>
  !d.photo ? [] : typeof d.photoSlides === "function" ? d.photoSlides(v) : d.photoSlides || [0];
export const visibleFields = (d, v = {}) => d.fields.filter((f) => !f.when || f.when(v));
