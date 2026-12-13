export function normalizeText(value: string | undefined | null): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function buildSearchableText(...parts: Array<string | undefined | null>): string {
  return normalizeText(parts.filter(Boolean).join(" "));
}
