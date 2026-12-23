/**
 * Generate a URL-safe slug from a project title (Vietnamese diacritics supported),
 * preserving the existing trailing 6-char unique suffix if present.
 */
export function buildAutoSlug(title: string, existingSlug: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  const suffixMatch = existingSlug.match(/-([a-z0-9]{6})$/);
  const suffix = suffixMatch ? suffixMatch[1] : existingSlug.slice(-6) || "ar2026";
  return `${base || "project"}-${suffix}`;
}
