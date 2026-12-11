// Print a Powered by Elevation (letterhead) document to PDF: the cover (no footer) and the body
// (with the "Powered by Elevation" footer bar on every page), joined together.
// Used by /api/letterhead/pdf and by the sign-off route (lib/server/proposals.js makePdf).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { launch, waitReady, watchErrors } from "../proposal/pdf";
import { normaliseDoc, brandOf } from "../letterhead/doc";

// Chrome's PDF margins take px, not pt (1pt = 4/3 px).
const pt = (n) => `${Math.round((n * 4) / 3 * 100) / 100}px`;

const artUris = {};
async function art(file) {
  const type = file.endsWith(".jpg") ? "image/jpeg" : "image/png";
  if (!artUris[file]) artUris[file] = `data:${type};base64,` + (await readFile(path.join(process.cwd(), "public", "letterhead", file))).toString("base64");
  return artUris[file];
}

async function printPart(browser, origin, doc, part) {
  const page = await browser.newPage();
  try {
    const errs = watchErrors(page);
    await page.evaluateOnNewDocument((d, p) => { window.__LETTERHEAD__ = d; window.__LETTERHEAD_PART__ = p; }, doc, part);
    await page.goto(`${origin}/letterhead/print`, { waitUntil: "networkidle0", timeout: 45000 });
    await waitReady(page, "__LETTERHEAD_READY__", ".lh-cover, .lh-body", errs);
    if (part === "cover") {
      return await page.pdf({ format: "A4", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    }
    const b = brandOf(doc);
    const reset = "<style>html,body{margin:0!important;padding:0!important}#header,#footer{padding:0!important}</style>";
    if (b.header) {
      // Standard: the dark header band across the top of every page, no footer.
      const band = await art(b.headerFile);
      return await page.pdf({
        format: "A4",
        printBackground: true,
        margin: { top: pt(b.top), right: pt(48), bottom: pt(b.bottom), left: pt(48) },
        displayHeaderFooter: true,
        headerTemplate: `${reset}<div style="width:100%;height:${pt(b.top)};margin:0;padding:0;position:relative;-webkit-print-color-adjust:exact;">
          <img src="${band}" style="position:absolute;left:0;top:0;width:100%;height:${pt(b.headerH)};display:block;" /></div>`,
        footerTemplate: "<span></span>",
      });
    }
    const bar = await art(b.footerFile);
    return await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: pt(b.top), right: pt(48), bottom: pt(b.bottom), left: pt(48) },
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: `${reset}<div style="width:100%;height:${pt(92)};margin:0;padding:0;position:relative;-webkit-print-color-adjust:exact;">
        <img src="${bar}" style="position:absolute;left:0;bottom:0;width:100%;height:${pt(48)};display:block;" /></div>`,
    });
  } finally {
    await page.close().catch(() => {});
  }
}

export async function renderLetterheadPdf(input, origin) {
  const doc = normaliseDoc(input);
  if (!doc.blocks.length && !doc.cover.on) throw new Error("Nothing to print");
  const browser = await launch();
  try {
    const out = await PDFDocument.create();
    const parts = [...(doc.cover.on ? ["cover"] : []), ...(doc.blocks.length ? ["body"] : [])];
    for (const part of parts) {
      const src = await PDFDocument.load(await printPart(browser, origin, doc, part));
      const pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach((p) => out.addPage(p));
    }
    out.setTitle((doc.cover.title || doc.fileName || "Document").replace(/\n/g, " – "));
    out.setAuthor("Elevation Recruitment Group");
    return Buffer.from(await out.save());
  } finally {
    await browser.close().catch(() => {});
  }
}
