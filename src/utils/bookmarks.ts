const BOOKMARK_KEY = "buildgood.quran.bookmarks.v1";

export function loadBookmarks(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(BOOKMARK_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(items: string[]): void {
  localStorage.setItem(BOOKMARK_KEY, JSON.stringify(items));
}

export function readPositiveParam(key: string, fallback: number): number {
  const raw = Number(new URLSearchParams(window.location.search).get(key));
  return Number.isInteger(raw) && raw > 0 ? raw : fallback;
}

export function toArabicDigits(value: number): string {
  return String(value).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}
