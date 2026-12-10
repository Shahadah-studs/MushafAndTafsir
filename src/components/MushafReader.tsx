import { useMemo } from "react";
import type { Ayah, SurahEditionData } from "../api/alquran";
import { toArabicDigits } from "../utils/bookmarks";
import type { ViewMode } from "./Toolbar";

interface MushafReaderProps {
  arabic: SurahEditionData;
  translation: SurahEditionData;
  surahNum: number;
  selectedAyahNum: number;
  viewMode: ViewMode;
  onSelectAyah: (ayahNum: number) => void;
}

export function MushafReader({
  arabic,
  translation,
  surahNum,
  selectedAyahNum,
  viewMode,
  onSelectAyah,
}: MushafReaderProps) {
  const pages = useMemo(() => {
    const grouped = new Map<number, Ayah[]>();
    for (const ayah of arabic.ayahs) {
      const list = grouped.get(ayah.page) ?? [];
      list.push(ayah);
      grouped.set(ayah.page, list);
    }
    return Array.from(grouped.entries());
  }, [arabic]);

  return (
    <section className="reader-panel" data-surah={surahNum} aria-label="Mushaf reader">
      <div className="surah-banner">
        <h2>{arabic.name}</h2>
        <p>
          {arabic.englishName} · {arabic.englishNameTranslation} · {arabic.revelationType}
        </p>
      </div>

      {viewMode === "mushaf" ? (
        pages.map(([pageNumber, ayahs]) => (
          <article className="mushaf-page" data-page={`— ${pageNumber} —`} key={pageNumber}>
            <header className="page-meta">
              <span>Page {pageNumber}</span>
              <span>Juz {ayahs[0].juz}</span>
            </header>
            <p className="mushaf-flow" dir="rtl" lang="ar">
              {ayahs.map((ayah) => {
                const selected = ayah.numberInSurah === selectedAyahNum;
                return (
                  <button
                    key={ayah.number}
                    type="button"
                    className={`ayah-inline ${selected ? "selected" : ""}`}
                    onClick={() => onSelectAyah(ayah.numberInSurah)}
                  >
                    {ayah.text}{" "}
                    <span className="ayah-ornament">﴿{toArabicDigits(ayah.numberInSurah)}﴾</span>{" "}
                  </button>
                );
              })}
            </p>
          </article>
        ))
      ) : (
        <div className="study-list">
          {arabic.ayahs.map((ayah, idx) => {
            const selected = ayah.numberInSurah === selectedAyahNum;
            return (
              <article
                key={ayah.number}
                className={`study-card ${selected ? "selected" : ""}`}
                onClick={() => onSelectAyah(ayah.numberInSurah)}
              >
                <div className="study-meta">
                  <span>
                    {surahNum}:{ayah.numberInSurah}
                  </span>
                  <span>
                    Page {ayah.page} · Juz {ayah.juz}
                  </span>
                </div>
                <p className="arabic-line" dir="rtl" lang="ar">
                  {ayah.text}
                </p>
                <p className="translation-line">{translation.ayahs[idx]?.text}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
