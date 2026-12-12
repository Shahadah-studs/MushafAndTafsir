import { useState, type FormEvent } from "react";
import type { LocalProfile } from "./utils/bookmarks";

interface AuthScreenProps {
  profiles: LocalProfile[];
  onSelectProfile: (profile: LocalProfile) => void;
  onCreateProfile: (name: string, goal: string) => Promise<void>;
}

const GOALS = [
  "Daily Khatmah & Reflection",
  "Hifz & Verse Looping",
  "Halqah Study Circle",
];

export function AuthScreen({
  profiles,
  onSelectProfile,
  onCreateProfile,
}: AuthScreenProps) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState(GOALS[0]);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onCreateProfile(trimmed, goal);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="shell">
      <header className="hero">
        <div>
          <span className="badge">Quran Track · BuildGood · Local IndexedDB</span>
          <h1>Mushaf &amp; Tafsir Studio</h1>
          <p className="subtitle">
            Create an offline local profile to keep your personal reflection notes, saved
            ayahs, and Khatmah progress private on this device.
          </p>
        </div>
      </header>

      <main className="workspace" style={{ marginTop: "18px" }}>
        <section className="reader-panel">
          <h2 style={{ marginTop: 0 }}>Create Local Profile</h2>
          <form onSubmit={handleSubmit} className="study-list">
            <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Reader Name</span>
              <input
                type="text"
                required
                maxLength={40}
                placeholder="e.g. Amina or Halqah Group A"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  font: "inherit",
                }}
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>Study Focus</span>
              <select value={goal} onChange={(e) => setGoal(e.target.value)}>
                {GOALS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="chip"
              style={{
                background: "var(--accent)",
                borderColor: "var(--accent)",
                color: "#fff",
                marginTop: "6px",
              }}
            >
              {saving ? "Creating…" : "Enter Mushaf Studio"}
            </button>
          </form>
        </section>

        <aside className="tafsir-panel">
          <h3 style={{ marginTop: 0 }}>Existing Device Profiles</h3>
          {profiles.length === 0 ? (
            <p className="subtitle">
              No local profiles yet. Create one on the left—everything stays in IndexedDB
              with zero external accounts.
            </p>
          ) : (
            <div className="study-list">
              {profiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="study-card"
                  style={{ textAlign: "left", background: "var(--surface)" }}
                  onClick={() => onSelectProfile(p)}
                >
                  <div className="study-meta">
                    <strong style={{ color: "var(--ink)", fontSize: "0.95rem" }}>
                      {p.name}
                    </strong>
                    <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p style={{ margin: "6px 0 0", color: "var(--muted)", fontSize: "0.85rem" }}>
                    {p.goal}
                  </p>
                </button>
              ))}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
