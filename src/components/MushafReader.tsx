import { useEffect, useMemo, useRef } from "react";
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

const BISMILLAH_ANY_MARKS =
  /^[\uFEFF\s]*ب[\u064B-\u065F\u0670]*س[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ه[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ر[\u064B-\u065F\u0670]*ح[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670\u0640]*ن[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ر[\u064B-\u065F\u0670]*ح[\u064B-\u065F\u0670]*ي[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*\s*/;

function formatAyahText(text: string, surahNum: number, ayahNum: number): string {
  const cleaned = text.replace(/^\uFEFF/, "");
  if (surahNum !== 1 && surahNum !== 9 && ayahNum === 1) {
    return cleaned.replace(BISMILLAH_ANY_MARKS, "");
  }
  return cleaned;
}

export function MushafReader({
  arabic,
  translation,
  surahNum,
  selectedAyahNum,
  viewMode,
  onSelectAyah,
}: MushafReaderProps) {
  const activeElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    activeElRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [selectedAyahNum, surahNum, viewMode]);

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
                const displayText = formatAyahText(ayah.text, surahNum, ayah.numberInSurah);
                return (
                  <button
                    key={ayah.number}
                    ref={(el) => {
                      if (selected) activeElRef.current = el;
                    }}
                    type="button"
                    className={`ayah-inline ${selected ? "selected" : ""}`}
                    onClick={() => onSelectAyah(ayah.numberInSurah)}
                  >
                    {displayText}{" "}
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
            const displayText = formatAyahText(ayah.text, surahNum, ayah.numberInSurah);
            return (
              <article
                key={ayah.number}
                ref={(el) => {
                  if (selected) activeElRef.current = el;
                }}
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
                  {displayText}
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
