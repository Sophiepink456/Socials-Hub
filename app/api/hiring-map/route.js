// Checks the locations typed into a Hiring Map slide, so the form can say which ones the map
// couldn't place. GET ?q=Sheffield&q=Remote -> { results: [{ q, kind }] } (kind: point, area, off, unknown).
import { findPlace } from "../../../lib/hiringmap";

export const runtime = "nodejs";

export async function GET(req) {
  const qs = new URL(req.url).searchParams.getAll("q").slice(0, 30).map((q) => String(q).slice(0, 60));
  return Response.json({ results: qs.map((q) => ({ q, kind: findPlace(q).kind })) });
}
