const API_BASE = "https://api.alquran.cloud/v1";

export interface SurahSummary {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: "Meccan" | "Medinan";
}

export interface EditionMeta {
  identifier: string;
  language: string;
  name: string;
  englishName: string;
  format: string;
  type: string;
  direction?: "rtl" | "ltr" | null;
}

export interface Ayah {
  number: number;
  numberInSurah: number;
  text: string;
  audio?: string;
  juz: number;
  page: number;
  hizbQuarter: number;
}

export interface SurahEditionData {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: string;
  edition: EditionMeta;
  ayahs: Ayah[];
}

export type SurahBundle = [
  SurahEditionData,
  SurahEditionData,
  SurahEditionData,
  SurahEditionData,
];

interface ApiEnvelope<T> {
  code: number;
  status: string;
  data: T;
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  if (!res.ok) {
    throw new Error(`API request failed (${res.status}) for ${path}`);
  }
  const payload = (await res.json()) as ApiEnvelope<T>;
  if (payload.code !== 200) {
    throw new Error(payload.status || "Unexpected API response");
  }
  return payload.data;
}

export function fetchSurahs(signal?: AbortSignal): Promise<SurahSummary[]> {
  return getJson<SurahSummary[]>("/surah", signal);
}

export function fetchTafsirEditions(signal?: AbortSignal): Promise<EditionMeta[]> {
  return getJson<EditionMeta[]>("/edition/type/tafsir", signal);
}

export function fetchSurahBundle(
  surahNumber: number,
  translationId: string,
  tafsirId: string,
  reciterId = "ar.alafasy",
  signal?: AbortSignal,
): Promise<SurahBundle> {
  const editions = ["quran-uthmani", translationId, tafsirId, reciterId]
    .map(encodeURIComponent)
    .join(",");
  return getJson<SurahBundle>(`/surah/${surahNumber}/editions/${editions}`, signal);
}
