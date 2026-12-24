export interface ARTrackabilityScore {
  score: number;
  rating: "excellent" | "good" | "weak";
}

/**
 * Lightweight client-side AR trackability analyzer (0-100):
 * Evaluates luminance contrast spread and spatial gradient/corner distribution
 * across a 6x6 grid to predict how fast and stably 8th Wall SLAM will track the target.
 */
export function analyzeCanvasTrackability(
  canvas: HTMLCanvasElement | null,
): ARTrackabilityScore {
  if (!canvas || canvas.width < 16 || canvas.height < 16) {
    return { score: 0, rating: "weak" };
  }

  // Downsample to ~180px wide for instant <3ms evaluation
  const sampleW = 180;
  const sampleH = Math.max(
    40,
    Math.round((canvas.height / canvas.width) * sampleW),
  );
  const off = document.createElement("canvas");
  off.width = sampleW;
  off.height = sampleH;
  const ctx = off.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { score: 50, rating: "good" };

  ctx.drawImage(canvas, 0, 0, sampleW, sampleH);
  const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

  const total = sampleW * sampleH;
  const gray = new Float32Array(total);
  let sum = 0;

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    gray[p] = lum;
    sum += lum;
  }

  const mean = sum / total;
  let variance = 0;
  for (let i = 0; i < total; i++) {
    const d = gray[i] - mean;
    variance += d * d;
  }
  const stdDev = Math.sqrt(variance / total);

  // Measure Sobel edge/corner feature density across a 6x6 grid
  const GRID = 6;
  const cellHits = new Uint16Array(GRID * GRID);
  let strongFeatures = 0;

  for (let y = 1; y < sampleH - 1; y++) {
    const gyCell = Math.min(GRID - 1, Math.floor((y / sampleH) * GRID));
    for (let x = 1; x < sampleW - 1; x++) {
      const idx = y * sampleW + x;
      const gx =
        -gray[idx - sampleW - 1] +
        gray[idx - sampleW + 1] -
        2 * gray[idx - 1] +
        2 * gray[idx + 1] -
        gray[idx + sampleW - 1] +
        gray[idx + sampleW + 1];
      const gy =
        -gray[idx - sampleW - 1] -
        2 * gray[idx - sampleW] -
        gray[idx - sampleW + 1] +
        gray[idx + sampleW - 1] +
        2 * gray[idx + sampleW] +
        gray[idx + sampleW + 1];
      const mag = Math.abs(gx) + Math.abs(gy);
      if (mag > 95) {
        strongFeatures += 1;
        const gxCell = Math.min(GRID - 1, Math.floor((x / sampleW) * GRID));
        cellHits[gyCell * GRID + gxCell] += 1;
      }
    }
  }

  let activeCells = 0;
  for (let i = 0; i < cellHits.length; i++) {
    if (cellHits[i] >= 4) activeCells += 1;
  }

  // Weighted composite score:
  // - 35% contrast spread (stdDev >= 55 -> full marks)
  // - 35% spatial coverage across 6x6 grid (activeCells / 36)
  // - 30% overall feature density (strongFeatures / total >= 0.08 -> full marks)
  const contrastScore = Math.min(1, stdDev / 55) * 35;
  const coverageScore = (activeCells / (GRID * GRID)) * 35;
  const densityScore = Math.min(1, strongFeatures / (total * 0.08)) * 30;

  const score = Math.max(
    5,
    Math.min(100, Math.round(contrastScore + coverageScore + densityScore)),
  );
  const rating = score >= 75 ? "excellent" : score >= 50 ? "good" : "weak";

  return { score, rating };
}
