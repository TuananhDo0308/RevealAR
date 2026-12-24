"use client";

import { LUMINANCE_TARGET_CONFIG } from "@/constants/ar";
import type { EighthWallTargetData } from "@/types";

export type { EighthWallTargetData };

/**
 * Enhances a grayscale luminance buffer with 2%-98% percentile contrast stretching
 * and a subtle 3x3 unsharp mask so 8th Wall extracts dense, rock-solid keypoints.
 */
function enhanceLuminanceBuffer(
  gray: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const total = width * height;
  const hist = new Uint32Array(256);
  for (let i = 0; i < total; i++) {
    hist[gray[i]] += 1;
  }

  const lowCut = Math.floor(total * 0.02);
  const highCut = Math.floor(total * 0.98);
  let acc = 0;
  let minLum = 0;
  let maxLum = 255;

  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= lowCut) {
      minLum = v;
      break;
    }
  }
  acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= highCut) {
      maxLum = v;
      break;
    }
  }

  const range = Math.max(24, maxLum - minLum);
  const stretched = new Uint8ClampedArray(total);
  for (let i = 0; i < total; i++) {
    const norm = ((gray[i] - minLum) * 255) / range;
    stretched[i] = norm < 0 ? 0 : norm > 255 ? 255 : Math.round(norm);
  }

  // Subtle unsharp mask (amount = 0.45) to sharpen feature edges without amplifying noise
  const out = new Uint8ClampedArray(stretched);
  const amount = 0.45;
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      const blur =
        (stretched[idx - width - 1] +
          stretched[idx - width] +
          stretched[idx - width + 1] +
          stretched[idx - 1] +
          stretched[idx] +
          stretched[idx + 1] +
          stretched[idx + width - 1] +
          stretched[idx + width] +
          stretched[idx + width + 1]) /
        9;
      const sharp = stretched[idx] + amount * (stretched[idx] - blur);
      out[idx] = sharp < 0 ? 0 : sharp > 255 ? 255 : Math.round(sharp);
    }
  }
  return out;
}

/**
 * Converts an arbitrary image URL (PNG/JPEG/WebP/SVG) into a contrast-enhanced
 * grayscale luminance JPEG (up to 960px) matching 8th Wall's planar image target spec.
 */
export async function generateLuminanceTarget(
  imageUrl: string,
  index: number,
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
    img.onerror = () =>
      reject(new Error(`Failed to load target image: ${imageUrl}`));
    img.src = imageUrl;
  });

  const maxDim = LUMINANCE_TARGET_CONFIG.maxDimension;
  const naturalW = img.naturalWidth || maxDim;
  const naturalH = img.naturalHeight || 540;
  const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
  const width = Math.max(
    LUMINANCE_TARGET_CONFIG.minDimension,
    Math.round(naturalW * scale),
  );
  const height = Math.max(
    LUMINANCE_TARGET_CONFIG.minDimension,
    Math.round(naturalH * scale),
  );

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

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    gray[p] = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2],
    );
  }

  const enhanced = enhanceLuminanceBuffer(gray, width, height);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const lum = enhanced[p];
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
  }
  ctx.putImageData(imageData, 0, 0);

  const quality = LUMINANCE_TARGET_CONFIG.jpegQuality;
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) =>
        b ? resolve(b) : reject(new Error("Failed to encode luminance JPEG")),
      "image/jpeg",
      quality,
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
  onProgress?: (percent: number) => void,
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
      i,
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
