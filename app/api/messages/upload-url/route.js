import path from "path";
import crypto from "crypto";
import { getUser, userIsBlocked } from "@/lib/db";
import { remote, remoteOn } from "@/lib/remote";

export const dynamic = "force-dynamic";

const LIMITS = { image: 5 * 1024 * 1024, video: 50 * 1024 * 1024, audio: 15 * 1024 * 1024, doc: 20 * 1024 * 1024 };
const EXT = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
  "video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov",
  "audio/webm": ".webm", "audio/ogg": ".ogg", "audio/mpeg": ".mp3", "audio/mp4": ".m4a", "audio/wav": ".wav",
  "application/pdf": ".pdf", "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/vnd.ms-powerpoint": ".ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
  "text/plain": ".txt", "text/csv": ".csv",
};

/* Presign a direct browser→Supabase Storage upload. The file bytes never cross
   the function, so uploads keep working past the serverless request-body limit
   (~4.5MB on Vercel). The client PUTs to `url`, then POSTs JSON to send-media
   to record the message. Returns success:false → client falls back to posting
   the file through send-media (local dev without Supabase). */
export async function POST(req) {
  const u = await getUser();
  if (!u) return Response.json({ success: false, error: "unauthorized" }, { status: 401 });
  if (await userIsBlocked(u)) return Response.json({ success: false, error: "You are blocked." }, { status: 403 });
  if (!remoteOn) return Response.json({ success: false, error: "unavailable" }, { status: 503 });
  const b = await req.json().catch(() => null);
  const kind = String(b?.kind || "image");
  const size = Number(b?.size || 0);
  if (size > (LIMITS[kind] || LIMITS.image)) {
    return Response.json({ success: false, error: "File too large" }, { status: 400 });
  }
  const ext = EXT[b?.type] || path.extname(String(b?.name || "")).toLowerCase() || ".bin";
  const name = crypto.randomBytes(12).toString("hex") + ext;
  const up = await remote.signedUpload(name);
  if (!up?.signedUrl || !up?.publicUrl) {
    return Response.json({ success: false, error: "unavailable" }, { status: 503 });
  }
  return Response.json({ success: true, url: up.signedUrl, publicUrl: up.publicUrl });
}
