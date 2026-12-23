import { KONVA_SNAP_THRESHOLD_PX } from "@/constants/studio";
import type { CanvasBoundsPx, SnapGuideLine, SpatialBlock } from "@/types";
import { collectDescendantIds } from "../utils/hierarchy";

export interface SnapResult {
  snappedWorldX: number;
  snappedWorldY: number;
  guides: SnapGuideLine[];
}

function getBlockBoundsPx(
  block: SpatialBlock,
  targetWidthPx: number,
): CanvasBoundsPx {
  const cx = block.x * targetWidthPx;
  const cy = -block.y * targetWidthPx;
  const halfW = (block.width * targetWidthPx) / 2;
  const halfH = (block.height * targetWidthPx) / 2;
  return {
    left: cx - halfW,
    centerX: cx,
    right: cx + halfW,
    top: cy - halfH,
    centerY: cy,
    bottom: cy + halfH,
  };
}

export function computeSmartSnap(params: {
  draggedBlock: SpatialBlock;
  candidateWorldX: number;
  candidateWorldY: number;
  allBlocks: SpatialBlock[];
  targetWidthPx: number;
  targetHeightPx: number;
  zoom: number;
}): SnapResult {
  const {
    draggedBlock,
    candidateWorldX,
    candidateWorldY,
    allBlocks,
    targetWidthPx,
    targetHeightPx,
    zoom,
  } = params;

  const threshold = KONVA_SNAP_THRESHOLD_PX / Math.max(0.25, zoom);
  const halfW = (draggedBlock.width * targetWidthPx) / 2;
  const halfH = (draggedBlock.height * targetWidthPx) / 2;

  const excludedIds = collectDescendantIds(allBlocks, [draggedBlock.id]);

  // Reference boxes: AR target plane + all visible non-descendant blocks
  const referenceBoxes: CanvasBoundsPx[] = [
    {
      left: -targetWidthPx / 2,
      centerX: 0,
      right: targetWidthPx / 2,
      top: -targetHeightPx / 2,
      centerY: 0,
      bottom: targetHeightPx / 2,
    },
  ];

  for (const b of allBlocks) {
    if (!b.visible || excludedIds.has(b.id)) continue;
    referenceBoxes.push(getBlockBoundsPx(b, targetWidthPx));
  }

  const candLeft = candidateWorldX - halfW;
  const candCenterX = candidateWorldX;
  const candRight = candidateWorldX + halfW;

  const candTop = candidateWorldY - halfH;
  const candCenterY = candidateWorldY;
  const candBottom = candidateWorldY + halfH;

  let bestDx = Number.POSITIVE_INFINITY;
  let snappedWorldX = candidateWorldX;
  let bestVGuide: SnapGuideLine | null = null;

  let bestDy = Number.POSITIVE_INFINITY;
  let snappedWorldY = candidateWorldY;
  let bestHGuide: SnapGuideLine | null = null;

  const xPoints = [
    { val: candLeft, offset: -halfW },
    { val: candCenterX, offset: 0 },
    { val: candRight, offset: halfW },
  ];
  const yPoints = [
    { val: candTop, offset: -halfH },
    { val: candCenterY, offset: 0 },
    { val: candBottom, offset: halfH },
  ];

  for (const ref of referenceBoxes) {
    const refXs = [ref.left, ref.centerX, ref.right];
    for (const refX of refXs) {
      for (const pt of xPoints) {
        const diff = Math.abs(pt.val - refX);
        if (diff <= threshold && diff < bestDx) {
          bestDx = diff;
          snappedWorldX = refX - pt.offset;
          bestVGuide = {
            orientation: "vertical",
            position: refX,
            start: Math.min(ref.top, candTop) - 24,
            end: Math.max(ref.bottom, candBottom) + 24,
          };
        }
      }
    }

    const refYs = [ref.top, ref.centerY, ref.bottom];
    for (const refY of refYs) {
      for (const pt of yPoints) {
        const diff = Math.abs(pt.val - refY);
        if (diff <= threshold && diff < bestDy) {
          bestDy = diff;
          snappedWorldY = refY - pt.offset;
          bestHGuide = {
            orientation: "horizontal",
            position: refY,
            start: Math.min(ref.left, candLeft) - 24,
            end: Math.max(ref.right, candRight) + 24,
          };
        }
      }
    }
  }

  const guides: SnapGuideLine[] = [];
  if (bestVGuide) guides.push(bestVGuide);
  if (bestHGuide) guides.push(bestHGuide);

  return { snappedWorldX, snappedWorldY, guides };
}
