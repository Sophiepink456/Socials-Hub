// Nightly (vercel.json "crons"): ready copies and previews of any new branded ads, so the
// proposal form's ad picker is quick.
import { warmAds, listAds } from "../../../../lib/server/ads";
import { hasStore } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  const ok = secret ? req.headers.get("authorization") === `Bearer ${secret}` : /vercel-cron/i.test(req.headers.get("user-agent") || "");
  if (!ok) return Response.json({ error: "Not allowed" }, { status: 401 });
  if (!hasStore()) return Response.json({ ok: true, skipped: "no storage" });
  await listAds({ budgetMs: 60000 }).catch((e) => console.error(e)); // refresh the list and label new ads
  const r = await warmAds({ budgetMs: 220000 });
  return Response.json({ ok: true, ...r });
}
