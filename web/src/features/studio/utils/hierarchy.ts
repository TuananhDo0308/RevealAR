import type { SpatialBlock } from "@/types";

export function collectDescendantIds(
  blocks: SpatialBlock[],
  rootIds: Iterable<string>,
): Set<string> {
  const result = new Set<string>(rootIds);
  let changed = true;
  while (changed) {
    changed = false;
    for (const b of blocks) {
      if (b.parentId && result.has(b.parentId) && !result.has(b.id)) {
        result.add(b.id);
        changed = true;
      }
    }
  }
  return result;
}
