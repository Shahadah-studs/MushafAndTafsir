<div align="center">
  <img src="./public/favicon.svg" width="64" height="64" alt="MushafAndTafsir emblem" />
  <h1>MushafAndTafsir</h1>
  <p>Offline-first Uthmani Mushaf, verse-aligned tafsir, chained recitation audio, voice navigation, and multi-profile IndexedDB study persistence built for the Quran track at BuildGood (December 7–13, 2026).</p>
</div>

## Overview

Study circles and individual readers frequently split reading across separate tabs: one for page layout, another for translation or tafsir, another for audio recitation, and another for personal notes. **MushafAndTafsir** unifies those surfaces around a single `surah:ayah` selection with zero backend dependencies, zero `localStorage` usage, and full offline caching via native browser **IndexedDB**.

## Core Capabilities

- **Mushaf & Verse-by-Verse Layouts**: Groups Uthmani Arabic text (`quran-uthmani`) by `ayah.page` inside Medina-style framed pages with automatic Bismillah header handling across Surahs 1–114, or switches to a paired verse-by-verse translation layout.
- **Synchronized Tafsir Panel**: Discovers tafsir editions dynamically from `/edition/type/tafsir` and renders text direction (`rtl` or `ltr`) from edition metadata.
- **Single-Ayah & Full-Surah Recitation**: Chains verse audio via `onEnded` across reciters (`ar.alafasy`, `ar.husary`, `ar.minshawi`) while automatically advancing and smoothly scrolling the active ayah and tafsir into view.
- **Single-Shot Voice Navigation**: Uses the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) for hands-free ayah stepping, playback control, bookmarking, and surah jumps, hiding cleanly on unsupported browsers.
- **Multi-Profile IndexedDB Storage**: Replaces `localStorage` with a versioned IndexedDB database (`buildgood.mushaf.db`) supporting local reader profiles, per-user reflection study cards, offline surah/tafsir caching, and a live Khatmah progress counter across all 6,236 ayahs.
- **Community Discussions**: Embeds pathname-mapped GitHub Discussions via Giscus in `index.html`.

## IndexedDB Schema (`buildgood.mushaf.db`)

| Object Store | Key Path | Purpose |
| --- | --- | --- |
| `profiles` | `id` | Stores local reader profiles (`name`, `goal`, `createdAt`) on the device |
| `session` | `key` | Tracks the active local profile ID (`current`) across reloads |
| `userCards` | `id` (`userId:surah:ayah`) | Stores per-user bookmarked ayahs with personal reflection notes |
| `surahCache` | `key` (`surah:trans:tafsir:reciter`) | Caches complete surah, translation, tafsir, and audio bundles for offline reading |
| `userProgress` | `id` (`userId:surah:ayah`) | Records unique ayahs read per profile to calculate Khatmah completion |

## Repository Structure

```text
.
├── .github/workflows/deploy.yml
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── favicon.svg
└── src/
    ├── App.tsx
    ├── AuthScreen.tsx
    ├── main.tsx
    ├── styles.css
    ├── api/
    │   └── alquran.ts
    ├── components/
    │   ├── MushafReader.tsx
    │   ├── Toolbar.tsx
    │   └── Voiceruns.tsx
    └── utils/
        └── bookmarks.ts
```

## Voice Commands

| Spoken Phrase | Action |
| --- | --- |
| `next` | Advance to the next ayah |
| `previous`, `prev`, `back` | Move to the previous ayah |
| `play` | Play recitation for the selected ayah |
| `play surah`, `full surah` | Start recitation from ayah 1 and advance automatically |
| `stop`, `pause` | Stop audio playback and reset position |
| `save`, `bookmark` | Save the active ayah and reflection note to IndexedDB |
| `surah <1-114>` | Jump directly to the specified surah |

## Deployment & HTTPS

1. Open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
2. `vite.config.ts` sets `base: "./"` so all compiled assets and `./favicon.svg` resolve cleanly on both `https://<username>.github.io/MushafAndTafsir/` and custom subdomains.
3. Pushing to `main` triggers `.github/workflows/deploy.yml`, which runs `npm install`, `tsc -b && vite build`, and publishes `dist/` with HTTPS enforced.

## Data Sources

- [Al Quran Cloud API](https://alquran.cloud) — surah metadata, Uthmani script, translations, tafsir editions, and verse-level audio URLs.
- [Quran.com Hackathons](https://quran.com) — BuildGood Quran track context.

