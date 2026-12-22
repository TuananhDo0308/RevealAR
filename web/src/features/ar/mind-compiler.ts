"use client";

interface MindARCompilerInstance {
  compileImageTargets: (
    images: HTMLImageElement[],
    progressCallback: (progress: number) => void
  ) => Promise<unknown>;
  exportData: () => Promise<Uint8Array>;
}

interface MindARModule {
  Compiler: new () => MindARCompilerInstance;
}

const MINDAR_COMPILER_CDN =
  "https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js";

/**
 * Loads an image URL and rasterizes it onto a high-contrast HTMLImageElement
 * (ensuring SVG samples or remote images work reliably with MindAR's canvas compiler).
 */
async function loadRasterImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.crossOrigin = "anonymous";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load target image: ${url}`));
    img.src = url;
  });

  // Cap max dimension at 1024px for fast compilation & great tracking accuracy
  const maxDim = 1024;
  const naturalW = img.naturalWidth || 900;
  const naturalH = img.naturalHeight || 600;
  const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
  const width = Math.max(256, Math.round(naturalW * scale));
  const height = Math.max(256, Math.round(naturalH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return img;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL("image/png");
  const rasterImg = new Image();
  await new Promise<void>((resolve, reject) => {
    rasterImg.onload = () => resolve();
    rasterImg.onerror = () => reject(new Error("Failed to rasterize image"));
    rasterImg.src = dataUrl;
  });
  return rasterImg;
}

async function importExternalModule<T>(url: string): Promise<T> {
  // Bypass bundler static analysis so browser loads the official MindAR ESM module directly
  const dynamicImport = new Function("u", "return import(u);") as (
    u: string
  ) => Promise<T>;
  return dynamicImport(url);
}

export async function compileMindFileInBrowser(
  imageUrls: string[],
  onProgress?: (percent: number) => void
): Promise<File> {
  if (imageUrls.length === 0) {
    throw new Error("At least one target image is required");
  }

  onProgress?.(5);
  const images = await Promise.all(imageUrls.map(loadRasterImage));
  onProgress?.(15);

  const mindar = await importExternalModule<MindARModule>(MINDAR_COMPILER_CDN);
  const compiler = new mindar.Compiler();

  await compiler.compileImageTargets(images, (progress) => {
    // MindAR reports progress in 0..100
    const normalized = Math.min(98, Math.max(15, Math.round(15 + progress * 0.83)));
    onProgress?.(normalized);
  });

  const exportedBuffer = await compiler.exportData();
  onProgress?.(100);

  const bytes = new Uint8Array(exportedBuffer);
  return new File([bytes], `targets-${Date.now()}.mind`, {
    type: "application/octet-stream",
  });
}
