import { useEffect, useRef, useState } from "react";

interface SpeechAlternativeLike {
  transcript: string;
}

interface SpeechResultLike {
  0: SpeechAlternativeLike;
  isFinal: boolean;
}

interface SpeechEventLike {
  results: ArrayLike<SpeechResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

interface VoicerunsProps {
  onNextAyah: () => void;
  onPrevAyah: () => void;
  onPlayVerse: () => void;
  onPlaySurah: () => void;
  onStop: () => void;
  onBookmark: () => void;
  onJumpSurah: (surah: number) => void;
}

function getSpeechCtor(): SpeechCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function Voiceruns({
  onNextAyah,
  onPrevAyah,
  onPlayVerse,
  onPlaySurah,
  onStop,
  onBookmark,
  onJumpSurah,
}: VoicerunsProps) {
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const supported = typeof window !== "undefined" && getSpeechCtor() !== null;

  useEffect(() => {
    return () => recRef.current?.stop();
  }, []);

  if (!supported) return null;

  function runCommand(raw: string) {
    const cmd = raw.toLowerCase().trim();
    setHeard(cmd);

    const surahMatch = cmd.match(/surah\s+(\d{1,3})/);
    if (surahMatch) {
      const n = Number(surahMatch[1]);
      if (n >= 1 && n <= 114) {
        onJumpSurah(n);
        return;
      }
    }

    if (cmd.includes("next")) onNextAyah();
    else if (cmd.includes("previous") || cmd.includes("prev") || cmd.includes("back")) onPrevAyah();
    else if (cmd.includes("full surah") || cmd.includes("play surah")) onPlaySurah();
    else if (cmd.includes("play")) onPlayVerse();
    else if (cmd.includes("stop") || cmd.includes("pause")) onStop();
    else if (cmd.includes("save") || cmd.includes("bookmark")) onBookmark();
  }

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechCtor();
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (last?.[0]?.transcript) {
        runCommand(last[0].transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  return (
    <div className="chips" style={{ marginTop: "10px" }}>
      <button type="button" className="chip" onClick={toggleMic}>
        {listening ? "Listening…" : "Voice command"}
      </button>
      {heard && <span style={{ fontSize: "0.82rem", color: "var(--muted)" }}>“{heard}”</span>}
    </div>
  );
}
