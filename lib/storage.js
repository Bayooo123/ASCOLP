import fs from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

// Local-disk storage works for `next dev`, but Vercel's filesystem is
// read-only at runtime outside /tmp, so production uploads go to Vercel
// Blob instead. (Supabase Storage would work here too now that the DB has
// moved to Supabase, but there's no reason to touch a working integration.)
export async function saveUpload(buffer, originalFilename, contentType) {
  const ext = path.extname(originalFilename || "").slice(0, 10);
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;

  if (process.env.VERCEL) {
    const blob = await put(safeName, buffer, {
      access: "public",
      contentType,
    });
    return blob.url;
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, safeName), buffer);
  return `/uploads/${safeName}`;
}
