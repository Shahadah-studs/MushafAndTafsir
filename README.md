<div align="center">
  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://w3.org" role="img" aria-label="Mushaf and Tafsir Studio emblem">
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#FCF8EC" stroke="#B58D3D" stroke-width="2"/>
    <rect x="7" y="7" width="50" height="50" rx="10" stroke="#DFD6C5" stroke-width="1"/>
    <path d="M16 20C21.5 20 27 21.8 32 25C37 21.8 42.5 20 48 20V44C42.5 44 37 45.8 32 49C27 45.8 21.5 44 16 44V20Z" stroke="#14533C" stroke-width="2.2" stroke-linejoin="round"/>
    <line x1="32" y1="25" x2="32" y2="49" stroke="#14533C" stroke-width="2"/>
    <line x1="20" y1="28" x2="27" y2="29.5" stroke="#B58D3D" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="20" y1="34" x2="27" y2="35.5" stroke="#B58D3D" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="37" y1="29.5" x2="44" y2="28" stroke="#B58D3D" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="37" y1="35.5" x2="44" y2="34" stroke="#B58D3D" stroke-width="1.6" stroke-linecap="round"/>
  </svg>

  <h1>MushafAndTafsir</h1>
  <p>Page-structured Uthmani Mushaf, verse-aligned tafsir, audio chaining, and voice navigation built for the Quran track at BuildGood (December 7–13, 2026).</p>

  <svg width="420" height="28" viewBox="0 0 420 28" fill="none" xmlns="http://w3.org" role="img" aria-label="Stack: TypeScript, React, Vite, GitHub Pages">
    <rect x="0.5" y="0.5" width="96" height="27" rx="6" fill="#E4EFE9" stroke="#14533C"/>
    <text x="48.5" y="18" text-anchor="middle" fill="#14533C" font-family="Inter, sans-serif" font-size="11" font-weight="600">TypeScript,</text>
    <rect x="106.5" y="0.5" width="76" height="27" rx="6" fill="#E4EFE9" stroke="#14533C"/>
    <text x="144.5" y="18" text-anchor="middle" fill="#14533C" font-family="Inter, sans-serif" font-size="11" font-weight="600">React 19,</text>
    <rect x="192.5" y="0.5" width="68" height="27" rx="6" fill="#E4EFE9" stroke="#14533C"/>
    <text x="226.5" y="18" text-anchor="middle" fill="#14533C" font-family="Inter, sans-serif" font-size="11" font-weight="600">Vite 6,</text>
    <rect x="270.5" y="0.5" width="149" height="27" rx="6" fill="#FCF8EC" stroke="#B58D3D"/>
    <text x="345" y="18" text-anchor="middle" fill="#1B2421" font-family="Inter, sans-serif" font-size="11" font-weight="600">Static GitHub Pages</text>
  </svg>
</div>

## Problem & Scope

Study circles frequently split reading across separate tabs: one for page layout, another for translation or tafsir, and another for recitation. Mushaf &amp; Tafsir Studio keeps those surfaces synchronized against a single `surah:ayah` selection with no backend, no user accounts, and shareable query parameters.

## Capabilities

- **Mushaf &amp; verse layouts**: Groups Arabic text by `ayah.page` with framed page boundaries, Bismillah suppression on Surahs 1 and 9, or switches to a verse-by-verse translation view.
- **Synchronized tafsir**: Loads `/edition/type/tafsir` dynamically and sets text direction (`rtl` vs `ltr`) from edition language metadata.
- **Single-ayah &amp; full-surah recitation**: Chains verse audio via `onEnded` across reciters (`ar.alafasy`, `ar.husary`, `ar.minshawi`) while advancing the active ayah and tafsir.
- **Single-shot voice commands**: Uses the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) when available and hides the control when unsupported.
- **Client persistence &amp; discussion**: Stores `surah:ayah` bookmarks in `localStorage`, writes `?surah=&ayah=` to the URL.

## Architecture

<svg width="680" height="136" viewBox="0 0 680 136" fill="none" xmlns="http://w3.org" role="img" aria-label="Client data flow diagram">
  <rect x="8" y="24" width="148" height="88" rx="10" fill="#FFFDF8" stroke="#DFD6C5" stroke-width="1.5"/>
  <text x="82" y="54" text-anchor="middle" fill="#14533C" font-family="Inter, sans-serif" font-size="12" font-weight="700">App.tsx</text>
  <text x="82" y="74" text-anchor="middle" fill="#586560" font-family="Inter, sans-serif" font-size="11">surahNum, ayahNum</text>
  <text x="82" y="92" text-anchor="middle" fill="#586560" font-family="Inter, sans-serif" font-size="11">playMode, bookmarks</text>

  <line x1="156" y1="68" x2="204" y2="68" stroke="#14533C" stroke-width="1.8"/>
  <polygon points="204,68 196,63 196,73" fill="#14533C"/>

  <rect x="206" y="24" width="212" height="88" rx="10" fill="#FCF8EC" stroke="#B58D3D" stroke-width="1.5"/>
  <text x="312" y="54" text-anchor="middle" fill="#1B2421" font-family="Inter, sans-serif" font-size="12" font-weight="700">src/api/alquran.ts</text>
  <text x="312" y="74" text-anchor="middle" fill="#586560" font-family="Inter, sans-serif" font-size="11">Al Quran Cloud API v1</text>
  <text x="312" y="92" text-anchor="middle" fill="#586560" font-family="Inter, sans-serif" font-size="11">Uthmani + Translation + Tafsir + Audio</text>

  <line x1="418" y1="68" x2="466" y2="68" stroke="#14533C" stroke-width="1.8"/>
  <polygon points="466,68 458,63 458,73" fill="#14533C"/>

  <rect x="468" y="14" width="204" height="48" rx="10" fill="#E4EFE9" stroke="#14533C" stroke-width="1.5"/>
  <text x="570" y="36" text-anchor="middle" fill="#14533C" font-family="Inter, sans-serif" font-size="12" font-weight="700">MushafReader + Toolbar</text>
  <text x="570" y="52" text-anchor="middle" fill="#1B2421" font-family="Inter, sans-serif" font-size="11">Page frames &amp; edition selectors</text>

  <rect x="468" y="74" width="204" height="48" rx="10" fill="#FFFDF8" stroke="#DFD6C5" stroke-width="1.5"/>
  <text x="570" y="96" text-anchor="middle" fill="#14533C" font-family="Inter, sans-serif" font-size="12" font-weight="700">Tafsir + Audio + Voiceruns</text>
  <text x="570" y="112" text-anchor="middle" fill="#586560" font-family="Inter, sans-serif" font-size="11">onEnded chaining &amp; speech triggers</text>
</svg>

## Repository Layout

```text
.
├── .github/workflows/deploy.yml
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── styles.css
    ├── api/alquran.ts
    ├── utils/bookmarks.ts
    └── components/
        ├── MushafReader.tsx
        ├── Toolbar.tsx
        └── Voiceruns.tsx
```

## Voice Commands

| Spoken phrase | Action |
| --- | --- |
| `next` | Advance to the next ayah |
| `previous`, `prev`, `back` | Move to the previous ayah |
| `play` | Play the selected ayah |
| `play surah`, `full surah` | Start from ayah 1 and advance on `ended` |
| `stop`, `pause` | Stop recitation and reset position |
| `save`, `bookmark` | Toggle bookmark for the active `surah:ayah` |
| `surah <1-114>` | Load that surah at ayah 1 |

## Deployment (GitHub Pages)

1. Open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
2. Keep `base: "./"` in `vite.config.ts` so built assets resolve under `/<repository>/`.
3. Push or edit files on `main`. The workflow installs dependencies with `npm install` (no lockfile required), runs `tsc -b && vite build`, and publishes `dist/`.

## Known Constraints

- **Autoplay policy**: Browsers block programmatic audio until a click initiates playback.
- **Verse-by-verse audio**: Chaining individual ayah files avoids large downloads on long surahs, with a brief network gap between verses.
- **Tafsir coverage**: Non-Arabic editions returned by `/edition/type/tafsir` vary in completeness and formatting.
- **Font URL**: Verify the `@font-face` `src` in `src/styles.css` points to a full WOFF2 file URL, not a bare domain.
- **Static boundary**: No OAuth or Quran ID sync runs on GitHub Pages; adding account sync requires a backend or edge worker.

## Data Sources

- [Al Quran Cloud API](https://alquran.cloud) — surah metadata, Uthmani text, translations, tafsir editions, and verse audio URLs.
- [Quran.com Hackathons](https://quran.com) — BuildGood Quran track context.
