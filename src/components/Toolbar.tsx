import type { EditionMeta, SurahSummary } from "../api/alquran";

export type ViewMode = "mushaf" | "study";

export const TRANSLATIONS = [
  { id: "en.sahih", label: "English — Saheeh International" },
  { id: "en.asad", label: "English — Muhammad Asad" },
  { id: "fr.hamidullah", label: "Français — Hamidullah" },
];

interface ToolbarProps {
  surahs: SurahSummary[];
  tafsirs: EditionMeta[];
  surahNum: number;
  translationId: string;
  tafsirId: string;
  viewMode: ViewMode;
  onSurahChange: (surah: number) => void;
  onTranslationChange: (id: string) => void;
  onTafsirChange: (id: string) => void;
  onViewModeChange: (mode: ViewMode) => void;
}

export function Toolbar({
  surahs,
  tafsirs,
  surahNum,
  translationId,
  tafsirId,
  viewMode,
  onSurahChange,
  onTranslationChange,
  onTafsirChange,
  onViewModeChange,
}: ToolbarProps) {
  return (
    <section className="toolbar" aria-label="Reader controls">
      <label>
        Surah
        <select value={surahNum} onChange={(e) => onSurahChange(Number(e.target.value))}>
          {surahs.map((s) => (
            <option key={s.number} value={s.number}>
              {s.number}. {s.englishName} ({s.name})
            </option>
          ))}
        </select>
      </label>

      <label>
        Translation
        <select value={translationId} onChange={(e) => onTranslationChange(e.target.value)}>
          {TRANSLATIONS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Tafsir
        <select value={tafsirId} onChange={(e) => onTafsirChange(e.target.value)}>
          {tafsirs.map((t) => (
            <option key={t.identifier} value={t.identifier}>
              [{t.language}] {t.englishName}
            </option>
          ))}
        </select>
      </label>

      <div className="mode-toggle" role="group" aria-label="Layout mode">
        <button
          type="button"
          className={viewMode === "mushaf" ? "active" : ""}
          onClick={() => onViewModeChange("mushaf")}
        >
          Mushaf
        </button>
        <button
          type="button"
          className={viewMode === "study" ? "active" : ""}
          onClick={() => onViewModeChange("study")}
        >
          Verse by verse
        </button>
      </div>
    </section>
  );
}
