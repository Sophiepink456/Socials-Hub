// Branded ads from the Drive folder: GET lists them, POST {id, updated} copies one in.
import { listAds, listAdsCached, importAd, warmAds } from "../../../../lib/server/ads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(req) {
  try {
    // ?warm=1: make ready copies of ads that haven't got one (the picker starts this in the background).
    if (new URL(req.url).searchParams.get("warm")) return Response.json(await warmAds({ budgetMs: 100000 }));
    // ?cached=1: the last list read from Drive, straight away (the page then asks for a fresh one).
    if (new URL(req.url).searchParams.get("cached")) {
      const c = await listAdsCached();
      if (c) return Response.json(c, { headers: { "Cache-Control": "no-store" } });
    }
    return Response.json(await listAds(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("ads list failed", e);
    return Response.json({ error: e.message || "Couldn't load the branded ads." }, { status: 502 });
  }
}

export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  try {
    return Response.json({ url: await importAd(body.id, body.updated) });
  } catch (e) {
    console.error("ad import failed", e);
    return Response.json({ error: e.message || "Couldn't fetch that ad." }, { status: 502 });
  }
}
