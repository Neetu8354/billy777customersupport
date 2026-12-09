/* Upload storage: Supabase Storage bucket "sg-media" when configured
   (public bucket), else local disk + /u/<name> route. */

import fs from "fs";
import path from "path";
import { remote, remoteOn } from "@/lib/remote";
import { UPLOAD_DIR } from "@/lib/db";

/* accept only URLs we could have produced: our public bucket or a local
   /u/ path — the JSON record mode of send-media trusts this check */
export function isMediaUrl(url) {
  if (typeof url !== "string") return false;
  if (url.startsWith("/u/")) return true;
  const base = process.env.SUPABASE_URL;
  return !!base && url.startsWith(`${base}/storage/v1/object/public/sg-media/`);
}

export async function storeUpload(name, buf, contentType) {
  if (remoteOn) {
    const publicUrl = await remote.upload(name, buf, contentType);
    if (publicUrl) return publicUrl;
    // fall through to local on storage failure (e.g. bucket missing on a
    // local dev machine) so dev keeps working
  }
  try {
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
    return `/u/${name}`;
  } catch {
    return null;
  }
}
