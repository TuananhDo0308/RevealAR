import { del, put } from "@vercel/blob";
import crypto from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

export type AssetKind = "target-image" | "mind-file" | "card-asset";

export interface UploadResult {
  url: string;
  pathname: string;
  size: number;
  contentType: string;
  provider: "vercel-blob" | "local";
}

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export async function uploadAsset(params: {
  file: File;
  userId: string;
  kind: AssetKind;
}): Promise<UploadResult> {
  const { file, userId, kind } = params;
  const ext = path.extname(file.name) || "";
  const base = sanitizeFilename(path.basename(file.name, ext) || "asset");
  const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${base}${ext.toLowerCase()}`;
  const pathname = `revealar/${userId}/${kind}/${uniqueName}`;
  const contentType = file.type || "application/octet-stream";

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(pathname, file, {
      access: "public",
      contentType,
      addRandomSuffix: false,
    });

    return {
      url: blob.url,
      pathname: blob.pathname,
      size: file.size,
      contentType,
      provider: "vercel-blob",
    };
  }

  // Local development fallback when BLOB_READ_WRITE_TOKEN is not configured
  const relativeDir = path.join("uploads", userId, kind);
  const fullDir = path.join(process.cwd(), "public", relativeDir);
  await mkdir(fullDir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  const fullFilePath = path.join(fullDir, uniqueName);
  await writeFile(fullFilePath, buffer);

  const publicUrl = `/${relativeDir.replace(/\\/g, "/")}/${uniqueName}`;
  return {
    url: publicUrl,
    pathname: publicUrl,
    size: file.size,
    contentType,
    provider: "local",
  };
}

export async function deleteAsset(url: string): Promise<void> {
  if (url.startsWith("https://") && process.env.BLOB_READ_WRITE_TOKEN) {
    await del(url);
    return;
  }

  if (url.startsWith("/uploads/")) {
    const targetPath = path.join(process.cwd(), "public", url);
    await unlink(targetPath).catch(() => undefined);
  }
}
