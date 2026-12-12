import { useEffect, useRef, useState } from "react";
import {
  type EditionMeta,
  type SurahBundle,
  type SurahSummary,
  fetchSurahBundle,
  fetchSurahs,
  fetchTafsirEditions,
} from "./api/alquran";
import { AuthScreen } from "./AuthScreen";
import { MushafReader } from "./components/MushafReader";
import { TRANSLATIONS, Toolbar, type ViewMode } from "./components/Toolbar";
import { Voiceruns } from "./components/Voiceruns";
import { NavDrawer } from "./components/NavDrawer";
import {
  type LocalProfile,
  type SavedStudyCard,
  deleteUserStudyCard,
  getActiveProfileId,
  getAllProfiles,
  getCachedSurah,
  getUserStudyCards,
  markUserAyahRead,
  putCachedSurah,
  readPositiveParam,
  saveProfile,
  saveUserStudyCard,
  setActiveProfileId,
} from "./utils/bookmarks";

const RECITERS = [
  { id: "ar.alafasy", label: "Mishary Alafasy" },
  { id: "ar.husary", label: "Mahmoud Khalil Al-Husary" },
  { id: "ar.minshawi", label: "Mohamed Siddiq El-Minshawi" },
];

const BISMILLAH_PREFIX =
  /^[\uFEFF\s]*ب[\u064B-\u065F\u0670]*س[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ه[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ر[\u064B-\u065F\u0670]*ح[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670\u0640]*ن[\u064B-\u065F\u0670]*\s+[اٱ][\u064B-\u065F\u0670]*ل[\u064B-\u065F\u0670]*ر[\u064B-\u065F\u0670]*ح[\u064B-\u065F\u0670]*ي[\u064B-\u065F\u0670]*م[\u064B-\u065F\u0670]*\s*/;

export default function App() {
  const [profiles, setProfiles] = useState<LocalProfile[]>([]);
  const [activeUser, setActiveUser] = useState<LocalProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [tafsirs, setTafsirs] = useState<EditionMeta[]>([]);
  const [surahNum, setSurahNum] = useState(() => Math.min(114, readPositiveParam("surah", 1)));
  const [selectedAyahNum, setSelectedAyahNum] = useState(() => readPositiveParam("ayah", 1));
  const [translationId, setTranslationId] = useState(TRANSLATIONS[0].id);
  const [tafsirId, setTafsirId] = useState("");
  const [reciterId, setReciterId] = useState(RECITERS[0].id);
  const [viewMode, setViewMode] = useState<ViewMode>("mushaf");
  const [bundle, setBundle] = useState<SurahBundle | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [cards, setCards] = useState<SavedStudyCard[]>([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [readCount, setReadCount] = useState(0);
  const [playMode, setPlayMode] = useState<"idle" | "verse" | "surah">("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    Promise.all([getAllProfiles(), getActiveProfileId()])
      .then(([list, currentId]) => {
        setProfiles(list);
        const found = list.find((p) => p.id === currentId) ?? null;
        setActiveUser(found);
      })
      .finally(() => setAuthReady(true));
  }, []);

  useEffect(() => {
    if (!activeUser) {
      setCards([]);
      setReadCount(0);
      return;
    }
    getUserStudyCards(activeUser.id).then(setCards);
  }, [activeUser]);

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
    const cacheKey = `${surahNum}:${translationId}:${tafsirId}:${reciterId}`;
    setLoading(true);
    setError(null);

    getCachedSurah(cacheKey)
      .then((cached) => {
        if (cached) {
          setBundle(cached);
          setFromCache(true);
          setSelectedAyahNum((prev) => (prev <= cached[0].ayahs.length ? prev : 1));
          setLoading(false);
          return null;
        }
        setFromCache(false);
        return fetchSurahBundle(surahNum, translationId, tafsirId, reciterId, controller.signal);
      })
      .then((fresh) => {
        if (!fresh) return;
        setBundle(fresh);
        setSelectedAyahNum((prev) => (prev <= fresh[0].ayahs.length ? prev : 1));
        putCachedSurah(cacheKey, fresh).catch(() => {});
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

    if (activeUser) {
      markUserAyahRead(activeUser.id, `${surahNum}:${selectedAyahNum}`)
        .then(setReadCount)
        .catch(() => {});
    }
  }, [surahNum, selectedAyahNum, activeUser]);

  const refKey = `${surahNum}:${selectedAyahNum}`;
  const currentCard = cards.find((c) => c.ref === refKey);

  useEffect(() => {
    setNoteDraft(currentCard?.note ?? "");
  }, [refKey, currentCard?.note]);

  async function handleCreateProfile(name: string, goal: string) {
    const profile: LocalProfile = {
      id: `user-${Date.now()}`,
      name,
      goal,
      createdAt: Date.now(),
    };
    await saveProfile(profile);
    await setActiveProfileId(profile.id);
    setProfiles((prev) => [profile, ...prev]);
    setActiveUser(profile);
  }

  async function handleSelectProfile(profile: LocalProfile) {
    await setActiveProfileId(profile.id);
    setActiveUser(profile);
  }

  async function handleSwitchUser() {
    stopAudio();
    await setActiveProfileId(null);
    setActiveUser(null);
  }

  const activeIndex = Math.max(0, selectedAyahNum - 1);
  const activeArabic = bundle?.[0].ayahs[activeIndex];
  const activeTranslation = bundle?.[1].ayahs[activeIndex];
  const activeTafsir = bundle?.[2].ayahs[activeIndex];
  const activeTafsirMeta = bundle?.[2].edition;
  const activeAudioUrl = bundle?.[3].ayahs[activeIndex]?.audio ?? "";
  const totalAyahs = bundle?.[0].ayahs.length ?? 0;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || playMode === "idle" || !activeAudioUrl) return;
    audio.load();
    audio.play().catch(() => setPlayMode("idle"));
  }, [playMode, activeAudioUrl, selectedAyahNum]);

  async function handleSaveStudyCard() {
    if (!activeUser || !bundle || !activeArabic) return;
    const cleanArabic =
      surahNum !== 1 && surahNum !== 9 && activeArabic.numberInSurah === 1
        ? activeArabic.text.replace(BISMILLAH_PREFIX, "")
        : activeArabic.text;

    const card: SavedStudyCard = {
      id: `${activeUser.id}:${refKey}`,
      userId: activeUser.id,
      ref: refKey,
      surahName: bundle[0].englishName,
      arabicText: cleanArabic,
      note: noteDraft.trim(),
      updatedAt: Date.now(),
    };
    await saveUserStudyCard(card);
    const updated = await getUserStudyCards(activeUser.id);
    setCards(updated);
  }

  async function handleRemoveStudyCard(id: string) {
    if (!activeUser) return;
    await deleteUserStudyCard(id);
    const updated = await getUserStudyCards(activeUser.id);
    setCards(updated);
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

  if (!authReady) {
    return (
      <div className="shell">
        <p className="status">Opening IndexedDB…</p>
      </div>
    );
  }

  if (!activeUser) {
    return (
      <AuthScreen
        profiles={profiles}
        onSelectProfile={handleSelectProfile}
        onCreateProfile={handleCreateProfile}
      />
    );
  }

  return (
    <div className="shell">
      <header className="hero">
        <div>
          <span className="badge">
            {activeUser.name} · {readCount}/6,236 ayahs ({((readCount / 6236) * 100).toFixed(1)}%)
            {fromCache ? " · Offline Ready" : ""}
          </span>
          <h1>MushafAndTafsir</h1>
          <p className="subtitle">
            {activeUser.goal} — IndexedDB offline Mushaf, verse-linked tafsir, and personal
            reflection cards.
          </p>
        </div>
        <div className="hero-links">
          <button type="button" className="chip" onClick={handleSwitchUser}>
            Switch Profile
          </button>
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
          <NavDrawer title={`${bundle[0].englishName} (${surahNum}:${selectedAyahNum})`}>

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
                onBookmark={handleSaveStudyCard}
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

            <section className="note-block" aria-label="Personal reflection">
              <h4>Personal Reflection &amp; Bookmark ({activeUser.name})</h4>
              <textarea
                rows={2}
                placeholder="Write a reflection note for this ayah…"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  font: "inherit",
                  resize: "vertical",
                }}
              />
              <div className="chips" style={{ marginTop: "8px" }}>
                <button
                  type="button"
                  className="chip"
                  style={{
                    background: "var(--accent)",
                    borderColor: "var(--accent)",
                    color: "#fff",
                  }}
                  onClick={handleSaveStudyCard}
                >
                  {currentCard ? "Update Saved Card" : "Save Ayah & Note"}
                </button>
                {currentCard && (
                  <button
                    type="button"
                    className="chip"
                    onClick={() => handleRemoveStudyCard(currentCard.id)}
                  >
                    Remove
                  </button>
                )}
              </div>
            </section>

            {activeTranslation && (
              <section className="note-block">
                <h4>Translation</h4>
                <p>{activeTranslation.text}</p>
              </section>
            )}

            {activeTafsir && (
              <section className="note-block">
                <h4>Tafsir · {activeTafsirMeta?.englishName}</h4>
                <p
                  className="tafsir-text"
                  dir={activeTafsirMeta?.language === "ar" ? "rtl" : "ltr"}
                  lang={activeTafsirMeta?.language || "en"}
                >
                  {activeTafsir.text}
                </p>
              </section>
            )}

            {cards.length > 0 && (
              <section className="note-block">
                <h4>Saved Study Cards ({cards.length})</h4>
                <div className="study-list">
                  {cards.map((card) => {
                    const [s, a] = card.ref.split(":").map(Number);
                    return (
                      <div
                        key={card.id}
                        className="study-card"
                        onClick={() => {
                          stopAudio();
                          setSurahNum(s);
                          setSelectedAyahNum(a);
                        }}
                      >
                        <div className="study-meta">
                          <strong>
                            {card.surahName} ({card.ref})
                          </strong>
                          <span>{new Date(card.updatedAt).toLocaleDateString()}</span>
                        </div>
                        {card.note && (
                          <p style={{ margin: "6px 0 0", fontSize: "0.88rem" }}>{card.note}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
         </NavDrawer>

        </main>
      )}
    </div>
  );
}
