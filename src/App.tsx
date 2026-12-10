import { useEffect, useState } from "react";
import {
  type EditionMeta,
  type SurahEditionData,
  type SurahSummary,
  fetchSurahBundle,
  fetchSurahs,
  fetchTafsirEditions,
} from "./api/alquran";
import { MushafReader } from "./components/MushafReader";
import { TRANSLATIONS, Toolbar, type ViewMode } from "./components/Toolbar";
import { loadBookmarks, readPositiveParam, saveBookmarks } from "./utils/bookmarks";

export default function App() {
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [tafsirs, setTafsirs] = useState<EditionMeta[]>([]);
  const [surahNum, setSurahNum] = useState(() => Math.min(114, readPositiveParam("surah", 1)));
  const [selectedAyahNum, setSelectedAyahNum] = useState(() => readPositiveParam("ayah", 1));
  const [translationId, setTranslationId] = useState(TRANSLATIONS[0].id);
  const [tafsirId, setTafsirId] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("mushaf");
  const [bundle, setBundle] = useState<[SurahEditionData, SurahEditionData, SurahEditionData] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(loadBookmarks);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchSurahs(controller.signal), fetchTafsirEditions(controller.signal)])
      .then(([surahList, tafsirList]) => {
        setSurahs(surahList);
        setTafsirs(tafsirList);
        const preferred =
          tafsirList.find((e) => e.identifier === "ar.muyassar") ??
          tafsirList.find((e) => e.language === "en") ??
          tafsirList[0];
        if (preferred) {
          setTafsirId(preferred.identifier);
        } else {
          setError("No tafsir editions returned by Al Quran Cloud.");
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if ((err as { name?: string }).name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Failed to load metadata.");
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!tafsirId) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchSurahBundle(surahNum, translationId, tafsirId, controller.signal)
      .then((data) => {
        setBundle(data);
        setSelectedAyahNum((prev) => (prev <= data[0].ayahs.length ? prev : 1));
      })
      .catch((err: unknown) => {
        if ((err as { name?: string }).name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Failed to load surah.");
        }
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [surahNum, translationId, tafsirId]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("surah", String(surahNum));
    url.searchParams.set("ayah", String(selectedAyahNum));
    window.history.replaceState({}, "", url);
  }, [surahNum, selectedAyahNum]);

  const activeIndex = Math.max(0, selectedAyahNum - 1);
  const activeArabic = bundle?.[0].ayahs[activeIndex];
  const activeTranslation = bundle?.[1].ayahs[activeIndex];
  const activeTafsir = bundle?.[2].ayahs[activeIndex];
  const activeTafsirMeta = bundle?.[2].edition;
  const bookmarkKey = `${surahNum}:${selectedAyahNum}`;
  const isBookmarked = bookmarks.includes(bookmarkKey);

  function toggleBookmark() {
    const next = isBookmarked
      ? bookmarks.filter((item) => item !== bookmarkKey)
      : [bookmarkKey, ...bookmarks];
    setBookmarks(next);
    saveBookmarks(next);
  }

  async function copyStudyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="shell">
      <header className="hero">
        <div>
          <span className="badge">Quran Track · BuildGood · Dec 7–13, 2026</span>
          <h1>Mushaf &amp; Tafsir Studio</h1>
          <p className="subtitle">
            Building a Connected Quran Community — page-accurate Uthmani Mushaf paired with
            verse-linked tafsir and shareable halqah links.
          </p>
        </div>
        <div className="hero-links">
          <a href="https://quran.com" target="_blank" rel="noreferrer">
            Quran.com Hackathons
          </a>
          <a href="https://alquran.cloud" target="_blank" rel="noreferrer">
            Al Quran Cloud API
          </a>
        </div>
      </header>

      <Toolbar
        surahs={surahs}
        tafsirs={tafsirs}
        surahNum={surahNum}
        translationId={translationId}
        tafsirId={tafsirId}
        viewMode={viewMode}
        onSurahChange={(nextSurah) => {
          setSurahNum(nextSurah);
          setSelectedAyahNum(1);
        }}
        onTranslationChange={setTranslationId}
        onTafsirChange={setTafsirId}
        onViewModeChange={setViewMode}
      />

      {error && <p className="status error">{error}</p>}
      {loading && <p className="status">Loading surah and tafsir…</p>}

      {!loading && !error && bundle && (
        <main className="workspace">
          <MushafReader
            arabic={bundle[0]}
            translation={bundle[1]}
            surahNum={surahNum}
            selectedAyahNum={selectedAyahNum}
            viewMode={viewMode}
            onSelectAyah={setSelectedAyahNum}
          />

          <aside className="tafsir-panel" aria-label="Tafsir panel">
            <div className="tafsir-header">
              <div>
                <span className="eyebrow">Selected Ayah</span>
                <h3>
                  {bundle[0].englishName} ({surahNum}:{selectedAyahNum})
                </h3>
              </div>
              <div className="tafsir-actions">
                <button type="button" onClick={toggleBookmark}>
                  {isBookmarked ? "Saved" : "Save"}
                </button>
                <button type="button" onClick={copyStudyLink}>
                  {copied ? "Copied" : "Share"}
                </button>
              </div>
            </div>

            {activeArabic && (
              <p className="arabic-focus" dir="rtl" lang="ar">
                {activeArabic.text}
              </p>
            )}

            {activeTranslation && (
              <section className="note-block">
                <h4>Translation</h4>
                <p>{activeTranslation.text}</p>
              </section>
            )}

            {activeTafsir && (
              <section className="note-block">
                <h4>Tafsir · {activeTafsirMeta?.englishName}</h4>
                <p className="tafsir-text">{activeTafsir.text}</p>
              </section>
            )}

            {bookmarks.length > 0 && (
              <section className="note-block">
                <h4>Saved Ayahs</h4>
                <div className="chips">
                  {bookmarks.map((ref) => {
                    const [s, a] = ref.split(":").map(Number);
                    return (
                      <button
                        key={ref}
                        type="button"
                        className="chip"
                        onClick={() => {
                          setSurahNum(s);
                          setSelectedAyahNum(a);
                        }}
                      >
                        {ref}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </aside>
        </main>
      )}
    </div>
  );
}
