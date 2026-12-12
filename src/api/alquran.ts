const API_BASE = "https://api.alquran.cloud/v1";
const QURAN_COM_BASE = "https://api.quran.com/v4";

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

const ENGLISH_TAFSIRS: Array<{ meta: EditionMeta; resourceId: number }> = [
  {
    resourceId: 169,
    meta: {
      identifier: "qcom.169",
      language: "en",
      name: "Tafsir Ibn Kathir (Abridged)",
      englishName: "Tafsir Ibn Kathir (Abridged)",
      format: "text",
      type: "tafsir",
      direction: "ltr",
    },
  },
  {
    resourceId: 168,
    meta: {
      identifier: "qcom.168",
      language: "en",
      name: "Ma'arif al-Qur'an",
      englishName: "Ma'arif al-Qur'an (Mufti Muhammad Shafi)",
      format: "text",
      type: "tafsir",
      direction: "ltr",
    },
  },
  {
    resourceId: 817,
    meta: {
      identifier: "qcom.817",
      language: "en",
      name: "Tazkirul Quran",
      englishName: "Tazkirul Quran (Maulana Wahiduddin Khan)",
      format: "text",
      type: "tafsir",
      direction: "ltr",
    },
  },
];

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

function stripHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
}

async function fetchQuranComTafsir(
  surahNumber: number,
  resourceId: number,
  meta: EditionMeta,
  template: SurahEditionData,
  signal?: AbortSignal,
): Promise<SurahEditionData> {
  const url = `${QURAN_COM_BASE}/tafsirs/${resourceId}/by_chapter/${surahNumber}?per_page=300`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`English tafsir request failed (${res.status})`);
  }
  const json = (await res.json()) as {
    tafsirs?: Array<{ verse_key: string; text: string }>;
  };

  const byVerse = new Map<string, string>();
  for (const item of json.tafsirs ?? []) {
    byVerse.set(item.verse_key, stripHtml(item.text));
  }

  return {
    ...template,
    edition: meta,
    ayahs: template.ayahs.map((ayah) => ({
      ...ayah,
      text:
        byVerse.get(`${surahNumber}:${ayah.numberInSurah}`) ||
        "Tafsir commentary for this verse is grouped with an adjacent ayah in this edition.",
    })),
  };
}

export function fetchSurahs(signal?: AbortSignal): Promise<SurahSummary[]> {
  return getJson<SurahSummary[]>("/surah", signal);
}

export async function fetchTafsirEditions(signal?: AbortSignal): Promise<EditionMeta[]> {
  const arabicEditions = await getJson<EditionMeta[]>("/edition/type/tafsir", signal);
  return [...ENGLISH_TAFSIRS.map((t) => t.meta), ...arabicEditions];
}

export async function fetchSurahBundle(
  surahNumber: number,
  translationId: string,
  tafsirId: string,
  reciterId = "ar.alafasy",
  signal?: AbortSignal,
): Promise<SurahBundle> {
  const englishEntry = ENGLISH_TAFSIRS.find((t) => t.meta.identifier === tafsirId);

  if (englishEntry) {
    const editions = ["quran-uthmani", translationId, reciterId]
      .map(encodeURIComponent)
      .join(",");
    const [arabic, translation, audio] = await getJson<
      [SurahEditionData, SurahEditionData, SurahEditionData]
    >(`/surah/${surahNumber}/editions/${editions}`, signal);

    const tafsir = await fetchQuranComTafsir(
      surahNumber,
      englishEntry.resourceId,
      englishEntry.meta,
      arabic,
      signal,
    );
    return [arabic, translation, tafsir, audio];
  }

  const editions = ["quran-uthmani", translationId, tafsirId, reciterId]
    .map(encodeURIComponent)
    .join(",");
  return getJson<SurahBundle>(`/surah/${surahNumber}/editions/${editions}`, signal);
}
