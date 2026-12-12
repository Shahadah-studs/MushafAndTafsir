const API_BASE = "https://api.alquran.cloud/v1";
const TAFSIR_CDN_BASE = "https://jsdelivr.net";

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

const ENGLISH_TAFSIRS: Array<{ meta: EditionMeta; slug: string }> = [
  {
    slug: "en-tafisr-ibn-kathir",
    meta: {
      identifier: "cdn.ibn-kathir",
      language: "en",
      name: "Tafsir Ibn Kathir (Abridged)",
      englishName: "Tafsir Ibn Kathir (Abridged)",
      format: "text",
      type: "tafsir",
      direction: "ltr",
    },
  },
  {
    slug: "en-tafsir-al-mukhtasar",
    meta: {
      identifier: "cdn.mukhtasar",
      language: "en",
      name: "English Al-Mukhtasar",
      englishName: "Al-Mukhtasar in Interpreting the Noble Quran",
      format: "text",
      type: "tafsir",
      direction: "ltr",
    },
  },
  {
    slug: "en-tafsir-maarif-ul-quran",
    meta: {
      identifier: "cdn.maarif",
      language: "en",
      name: "Ma'arif al-Qur'an",
      englishName: "Ma'arif al-Qur'an (Mufti Muhammad Shafi)",
      format: "text",
      type: "tafsir",
      direction: "ltr",
    },
  },
  {
    slug: "en-al-jalalayn",
    meta: {
      identifier: "cdn.jalalayn",
      language: "en",
      name: "Tafsir Al-Jalalayn",
      englishName: "Tafsir Al-Jalalayn",
      format: "text",
      type: "tafsir",
      direction: "ltr",
    },
  },
  {
    slug: "en-tazkirul-quran",
    meta: {
      identifier: "cdn.tazkirul",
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

function cleanText(raw: string): string {
  if (!raw.includes("<")) return raw.trim();
  const doc = new DOMParser().parseFromString(raw, "text/html");
  return (doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
}

async function fetchCdnTafsir(
  surahNumber: number,
  slug: string,
  meta: EditionMeta,
  template: SurahEditionData,
  signal?: AbortSignal,
): Promise<SurahEditionData> {
  const url = `${TAFSIR_CDN_BASE}/${slug}/${surahNumber}.json`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`English tafsir failed (${res.status}) for ${slug}`);
  }
  const json = (await res.json()) as {
    ayahs?: Array<{ ayah: number; text: string }>;
  };

  const byAyah = new Map<number, string>();
  for (const item of json.ayahs ?? []) {
    byAyah.set(item.ayah, cleanText(item.text));
  }

  return {
    ...template,
    edition: meta,
    ayahs: template.ayahs.map((ayah) => ({
      ...ayah,
      text:
        byAyah.get(ayah.numberInSurah) ||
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

    const tafsir = await fetchCdnTafsir(
      surahNumber,
      englishEntry.slug,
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
