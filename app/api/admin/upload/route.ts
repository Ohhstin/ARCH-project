import { NextResponse, type NextRequest } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { requireAdmin } from "@/lib/admin-api";

const MAX_BYTES = 10 * 1024 * 1024;

// Identify the image type from its first bytes, not the client-supplied name.
// SVG is deliberately excluded: served from /uploads it could run scripts.
function sniff(bytes: Uint8Array): string | null {
  const b = (i: number) => bytes[i];
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "jpg";
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return "png";
  if (b(0) === 0x47 && b(1) === 0x49 && b(2) === 0x46) return "gif";
  const ascii = (s: number, e: number) => String.fromCharCode(...bytes.slice(s, e));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp" && /avif|avis/.test(ascii(8, 12))) return "avif";
  return null;
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image must be 10 MB or smaller." }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext) {
    return NextResponse.json(
      { error: "Use a JPEG, PNG, WebP, AVIF or GIF image." },
      { status: 415 },
    );
  }

  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  // Hosted: Vercel Blob. Connecting a Blob store to the project sets
  // BLOB_READ_WRITE_TOKEN.
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await put(`cms/${name}`, Buffer.from(bytes), {
        access: "public",
        contentType: `image/${ext === "jpg" ? "jpeg" : ext}`,
      });
      return NextResponse.json({ url: blob.url }, { status: 201 });
    } catch (err) {
      console.error("Blob upload failed:", err);
      return NextResponse.json({ error: "Could not store the image in Vercel Blob." }, { status: 502 });
    }
  }

  if (process.env.VERCEL || process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Image storage is not set up. Connect a Vercel Blob store to this project, then redeploy." },
      { status: 503 },
    );
  }

  // Local development: write into public/uploads.
  try {
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), bytes);
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json(
      { error: "Could not store the image." },
      { status: 500 },
    );
  }
  return NextResponse.json({ url: `/uploads/${name}` }, { status: 201 });
}
