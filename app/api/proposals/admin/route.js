// Marketing admin: checks the code that lets the team download a PDF straight away.
import { checkAdminCode } from "../../../../lib/gate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tries = new Map(); // ip -> [count, since]

export async function POST(req) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  const now = Date.now();
  const t = tries.get(ip) || [0, now];
  if (now - t[1] > 15 * 60000) { t[0] = 0; t[1] = now; }
  if (t[0] >= 10) return Response.json({ ok: false, error: "Too many tries. Wait 15 minutes." }, { status: 429 });
  let body = {};
  try { body = await req.json(); } catch {}
  const ok = await checkAdminCode(body.code);
  if (!ok) { t[0]++; tries.set(ip, t); await new Promise((r) => setTimeout(r, 600)); }
  return Response.json({ ok }, { status: ok ? 200 : 401 });
}
