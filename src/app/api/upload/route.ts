import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { slugify } from "@/lib/api-utils";
import { requireAdminAuth } from "@/lib/auth";

export const runtime = "nodejs";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

function sanitizeUploadFilename(originalName: string, mimeType: string): string {
  const baseName = path.basename(originalName);
  const extFromName = path.extname(baseName);
  const nameWithoutExt = extFromName
    ? baseName.slice(0, -extFromName.length)
    : baseName;

  const cleanBase = slugify(nameWithoutExt).slice(0, 64) || "image";
  const extension = ALLOWED_MIME_EXTENSIONS[mimeType];

  return `${Date.now()}-${cleanBase}${extension}`;
}

export async function POST(request: Request) {
  const authError = await requireAdminAuth(request);
  if (authError) return authError;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Request must be valid multipart/form-data." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "Missing 'file' field in form data." },
      { status: 400 }
    );
  }

  if (fileEntry.size === 0) {
    return NextResponse.json(
      { error: "Uploaded file is empty." },
      { status: 400 }
    );
  }

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_MIME_EXTENSIONS, fileEntry.type)) {
    return NextResponse.json(
      {
        error:
          "Unsupported file type. Allowed MIME types: image/jpeg, image/png, image/webp, image/avif.",
      },
      { status: 400 }
    );
  }

  if (fileEntry.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File size exceeds the maximum allowed limit of 5MB." },
      { status: 413 }
    );
  }

  try {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });

    const filename = sanitizeUploadFilename(fileEntry.name || "image", fileEntry.type);
    const targetPath = path.join(uploadsDir, filename);
    const buffer = Buffer.from(await fileEntry.arrayBuffer());

    await writeFile(targetPath, buffer);

    return NextResponse.json({ url: `/uploads/${filename}` }, { status: 201 });
  } catch (error) {
    console.error("[Upload API Error]:", error);
    return NextResponse.json(
      { error: "Failed to save uploaded image." },
      { status: 500 }
    );
  }
}
