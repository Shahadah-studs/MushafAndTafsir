import { useEffect, useRef, useState } from "react";
import {
  type EditionMeta,
  type SurahBundle,
  type SurahSummary,
  fetchSurahBundle,
  fetchSurahs,
  fetchTafsirEditions,
} from "./api/alquran";
import { MushafReader } from "./components/MushafReader";
import { TRANSLATIONS, Toolbar, type ViewMode } from "./components/Toolbar";
import { Voiceruns } from "./components/Voiceruns";
import { loadBookmarks, readPositiveParam, saveBookmarks } from "./utils/bookmarks";

const RECITERS = [
  { id: "ar.alafasy", label: "Mishary Alafasy" },
  { id: "ar.husary", label: "Mahmoud Khalil Al-Husary" },
  { id: "ar.minshawi", label: "Mohamed Siddiq El-Minshawi" },
];

const BISMILLAH_PREFIX =
  /^[\uFEFF\s]*ب[\u064B-\u065F\u0670]*س[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ه[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ر[\u064B-\u065F\u0670]*ح[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670\u0640]*ن[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ر[\u064B-\u065F\u0670]*ح[\u064B-\u065F\u0670]*ي[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*\s*/;


export default function App() {
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [tafsirs, setTafsirs] = useState<EditionMeta[]>([]);
  const [surahNum, setSurahNum] = useState(() => Math.min(114, readPositiveParam("surah", 1)));
  const [selectedAyahNum, setSelectedAyahNum] = useState(() => readPositiveParam("ayah", 1));
  const [translationId, setTranslationId] = useState(TRANSLATIONS[0].id);
  const [tafsirId, setTafsirId] = useState("");
  const [reciterId, setReciterId] = useState(RECITERS[0].id);
  const [viewMode, setViewMode] = useState<ViewMode>("mushaf");
  const [bundle, setBundle] = useState<SurahBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(loadBookmarks);
  const [playMode, setPlayMode] = useState<"idle" | "verse" | "surah">("idle");
   const [tafsirLang, setTafsirLang] = useState<"ar" | "en">("ar");
  const [translatedTafsir, setTranslatedTafsir] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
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
    fetchSurahBundle(surahNum, translationId, tafsirId, reciterId, controller.signal)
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
  }, [surahNum, translationId, tafsirId, reciterId]);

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
  const activeAudioUrl = bundle?.[3].ayahs[activeIndex]?.audio ?? "";
  const totalAyahs = bundle?.[0].ayahs.length ?? 0;
   useEffect(() => {
    if (tafsirLang === "ar" || !activeTafsir?.text) {
      setTranslatedTafsir(null);
      setTranslating(false);
      return;
    }

    const cacheKey = `tafsir.en.${tafsirId}.${surahNum}:${selectedAyahNum}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      setTranslatedTafsir(cached);
      return;
    }

    const controller = new AbortController();
    setTranslating(true);

    const url = `https://googleapis.com{encodeURIComponent(
      activeTafsir.text,
    )}`;

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: unknown) => {
        const sentences = Array.isArray(data) && Array.isArray(data[0]) ? data[0] : [];
        const joined = sentences
          .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
          .join("")
          .trim();

        if (!joined) throw new Error("Empty response");
        localStorage.setItem(cacheKey, joined);
        setTranslatedTafsir(joined);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string }).name !== "AbortError") {
          setTranslatedTafsir("Translation temporarily unavailable. Switch back to AR.");
        }
      })
      .finally(() => setTranslating(false));

    return () => controller.abort();
  }, [tafsirLang, activeTafsir?.text, tafsirId, surahNum, selectedAyahNum]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || playMode === "idle" || !activeAudioUrl) return;
    audio.load();
    audio.play().catch(() => setPlayMode("idle"));
  }, [playMode, activeAudioUrl, selectedAyahNum]);
  const bookmarkKey = `${surahNum}:${selectedAyahNum}`;
  const isBookmarked = bookmarks.includes(bookmarkKey);

  function toggleBookmark() {
    const next = isBookmarked
      ? bookmarks.filter((item) => item !== bookmarkKey)
      : [bookmarkKey, ...bookmarks];
    setBookmarks(next);
    saveBookmarks(next);
  }

  function stopAudio() {
    setPlayMode("idle");
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
  }

  function handleAudioEnded() {
    if (playMode === "surah" && selectedAyahNum < totalAyahs) {
      setSelectedAyahNum((prev) => prev + 1);
      return;
    }
    setPlayMode("idle");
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
          <h1>MushafAndTafsir</h1>
          <p className="subtitle">
            Building a Connected Quran Community — page-accurate Uthmani Mushaf paired with
            verse-linked tafsir and shareable halqah links.
          </p>
        </div>
        <div className="hero-links">
          <a href="https://quran.com/devs" target="_blank" rel="noreferrer">
            Quran.com Hackathons
          </a>
          <a href="https://alquran.cloud/api" target="_blank" rel="noreferrer">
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
          stopAudio();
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
                <button
                  type="button"
                  disabled={selectedAyahNum <= 1}
                  onClick={() => setSelectedAyahNum((prev) => Math.max(1, prev - 1))}
                >
                  Prev ayah
                </button>
                <button
                  type="button"
                  disabled={selectedAyahNum >= totalAyahs}
                  onClick={() => setSelectedAyahNum((prev) => Math.min(totalAyahs, prev + 1))}
                >
                  Next ayah
                </button>
                <button type="button" onClick={toggleBookmark}>
                  {isBookmarked ? "Saved" : "Save"}
                </button>
                <button type="button" onClick={copyStudyLink}>
                  {copied ? "Copied" : "Share"}
                </button>
              </div>
            </div>

            <section className="note-block" aria-label="Audio recitation">
              <h4>Recitation</h4>
              <div className="chips">
                <select
                  aria-label="Reciter"
                  value={reciterId}
                  onChange={(e) => {
                    stopAudio();
                    setReciterId(e.target.value);
                  }}
                >
                  {RECITERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <button type="button" className="chip" onClick={() => setPlayMode("verse")}>
                  Play verse
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    setSelectedAyahNum(1);
                    setPlayMode("surah");
                  }}
                >
                  Play full surah
                </button>
                {playMode !== "idle" && (
                  <button type="button" className="chip" onClick={stopAudio}>
                    Stop
                  </button>
                )}
              </div>
              <audio
                ref={audioRef}
                controls
                src={activeAudioUrl}
                onEnded={handleAudioEnded}
                style={{ width: "100%", marginTop: "10px" }}
              />
              <Voiceruns
                onNextAyah={() => setSelectedAyahNum((prev) => Math.min(totalAyahs, prev + 1))}
                onPrevAyah={() => setSelectedAyahNum((prev) => Math.max(1, prev - 1))}
                onPlayVerse={() => setPlayMode("verse")}
                onPlaySurah={() => {
                  setSelectedAyahNum(1);
                  setPlayMode("surah");
                }}
                onStop={stopAudio}
                onBookmark={toggleBookmark}
                onJumpSurah={(n) => {
                  stopAudio();
                  setSurahNum(n);
                  setSelectedAyahNum(1);
                }}
              />
            </section>

            {activeArabic && (
              <p className="arabic-focus" dir="rtl" lang="ar">
                {surahNum !== 1 && surahNum !== 9 && activeArabic.numberInSurah === 1
                  ? activeArabic.text.replace(BISMILLAH_PREFIX, "")
                  : activeArabic.text}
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
                <div className="tafsir-header" style={{ marginBottom: "8px" }}>
                  <h4 style={{ margin: 0 }}>Tafsir · {activeTafsirMeta?.englishName}</h4>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => setTafsirLang((prev) => (prev === "ar" ? "en" : "ar"))}
                  >
                    {tafsirLang === "ar" ? "EN" : "AR"}
                  </button>
                </div>
                <p
                  className="tafsir-text"
                  dir={tafsirLang === "en" ? "ltr" : "rtl"}
                  lang={tafsirLang}
                >
                  {tafsirLang === "en"
                    ? translating
                      ? "Translating tafsir to English…"
                      : translatedTafsir || activeTafsir.text
                    : activeTafsir.text}
                </p>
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
                          stopAudio();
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
