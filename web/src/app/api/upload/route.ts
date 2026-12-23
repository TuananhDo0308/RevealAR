import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_MANIFEST_SIZE_BYTES,
} from "@/constants/upload";
import { auth } from "@/lib/auth";
import { uploadAsset } from "@/lib/storage";
import type { AssetKind } from "@/types";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const kindRaw = formData.get("kind");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing file in form data" },
        { status: 400 }
      );
    }

    const kind: AssetKind =
      kindRaw === "mind-file" || kindRaw === "card-asset"
        ? kindRaw
        : "target-image";

    if (kind === "mind-file") {
      const lower = file.name.toLowerCase();
      if (!lower.endsWith(".mind") && !lower.endsWith(".json")) {
        return NextResponse.json(
          { error: "Only .mind or .json target manifests are allowed" },
          { status: 400 }
        );
      }
      if (file.size > MAX_MANIFEST_SIZE_BYTES) {
        return NextResponse.json(
          { error: "Target manifest exceeds maximum size of 25MB" },
          { status: 400 }
        );
      }
    } else {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: "Only PNG, JPEG, and WebP images are supported" },
          { status: 400 }
        );
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return NextResponse.json(
          { error: "Image exceeds maximum size of 10MB" },
          { status: 400 }
        );
      }
    }

    const result = await uploadAsset({
      file,
      userId: session.user.id,
      kind,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("[POST /api/upload] Error:", error);
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
}
