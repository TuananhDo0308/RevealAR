"use client";

export interface EighthWallTargetData {
  type: "PLANAR";
  properties: {
    top: number;
    left: number;
    width: number;
    height: number;
    isRotated: boolean;
    originalWidth: number;
    originalHeight: number;
  };
  imagePath: string;
  metadata: null;
  name: string;
}

/**
 * Converts an arbitrary image URL (PNG/JPEG/WebP/SVG) into a crisp grayscale
 * luminance JPEG (max 720px) matching 8th Wall's planar image target spec.
 */
export async function generateLuminanceTarget(
  imageUrl: string,
  index: number
): Promise<{
  file: File;
  dataUrl: string;
  width: number;
  height: number;
}> {
  const img = new Image();
  img.crossOrigin = "anonymous";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load target image: ${imageUrl}`));
    img.src = imageUrl;
  });

  const maxDim = 720;
  const naturalW = img.naturalWidth || 720;
  const naturalH = img.naturalHeight || 480;
  const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
  const width = Math.max(240, Math.round(naturalW * scale));
  const height = Math.max(240, Math.round(naturalH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // Convert RGB to grayscale luminance for 8th Wall feature extraction
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    );
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
  }
  ctx.putImageData(imageData, 0, 0);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to encode luminance JPEG"))),
      "image/jpeg",
      0.9
    );
  });

  const file = new File([blob], `target-${index}_luminance.jpg`, {
    type: "image/jpeg",
  });

  return { file, dataUrl, width, height };
}

/**
 * Generates luminance JPEGs for all campaign targets, uploads them to storage,
 * and returns a manifest File (targets.json) ready for 8th Wall XR8.XrController.configure().
 */
export async function buildAndUploadEighthWallManifest(
  imageUrls: string[],
  onProgress?: (percent: number) => void
): Promise<File> {
  if (imageUrls.length === 0) {
    throw new Error("At least one target image is required");
  }

  const manifest: EighthWallTargetData[] = [];
  const total = imageUrls.length;

  for (let i = 0; i < total; i++) {
    onProgress?.(Math.round(((i + 0.2) / total) * 85));
    const { file, width, height } = await generateLuminanceTarget(
      imageUrls[i],
      i
    );

    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", "card-asset");

    const uploadRes = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!uploadRes.ok) {
      throw new Error(`Failed to upload luminance target #${i}`);
    }

    const uploaded = (await uploadRes.json()) as { url: string };

    manifest.push({
      type: "PLANAR",
      properties: {
        top: 0,
        left: 0,
        width,
        height,
        isRotated: false,
        originalWidth: width,
        originalHeight: height,
      },
      imagePath: uploaded.url,
      metadata: null,
      name: `target-${i}`,
    });

    onProgress?.(Math.round(((i + 1) / total) * 90));
  }

  onProgress?.(100);
  const jsonBlob = new Blob([JSON.stringify(manifest)], {
    type: "application/json",
  });

  return new File([jsonBlob], `targets-${Date.now()}.json`, {
    type: "application/json",
  });
}
