# MD Reader

A customizable, **read-only** Markdown viewer. Paste markdown text or upload /
drag-and-drop a `.md` file — it renders the document and never edits it.

## Features

- **Load** by pasting text, opening a file, drag-and-drop, or with the built-in sample.
- **Open a folder**: choose a folder and every `.md` / `.markdown` / `.mdx` file
  inside it (including sub-folders) is listed in a sidebar, grouped by
  directory, with a filter box. Click a file to read it. Hidden folders
  (`.git`, …) and `node_modules` are skipped. Uses the native folder picker
  where available (Chromium browsers — with a **Rescan** button to pick up
  changes) and falls back to a `webkitdirectory` upload in Firefox/Safari.
  Files are read locally in the browser; nothing is uploaded.
- **GitHub-Flavored Markdown**: tables, task lists, strikethrough, autolinks.
- **Syntax-highlighted code blocks** with a copy button.
- **Mermaid diagrams**: code fences tagged `mermaid` render as live flowcharts,
  sequence diagrams, and more. Diagrams render at their natural size (the box
  scrolls horizontally) instead of shrinking to an unreadable scale. Click a
  diagram — or its **Expand** button — to open a full-screen viewer with
  zoom and pan. Mermaid is loaded on demand (only when a document contains a
  diagram) and recolors with the reader theme.
- **Table of contents** generated from headings, with scroll highlighting.
- **Customizable reading**: theme (light / dark / sepia), font size, content
  width, and font family.
- **Remembers** your settings and last document in `localStorage`; theme is
  applied before first paint so there is no flash.
- **Print** view that renders just the article.
- Safe by default — markdown is rendered to React elements, never with
  `dangerouslySetInnerHTML`, so raw HTML in a file is not executed. The one
  exception is Mermaid output, which is rendered as SVG with mermaid's
  `securityLevel: 'strict'` (its labels are sanitized).

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL.

## Scripts

| Command           | Description                        |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Start the Vite dev server          |
| `npm run build`   | Type-check and build for production |
| `npm run preview` | Preview the production build        |

## Deploy to GitHub Pages

The app is entirely client-side, so any static host works. The build uses a
**relative asset base**, so it runs unchanged from a project path such as
`https://<user>.github.io/<repo>/` — no per-repo configuration needed.

1. Push this repository to GitHub (branch `main`).
2. In the repo, go to **Settings → Pages** and set **Source** to
   **GitHub Actions**.
3. Done. `.github/workflows/deploy.yml` builds and publishes on every push to
   `main` (and can be run manually from the **Actions** tab).

Other free static hosts — Cloudflare Pages, Netlify, Vercel — work with the same
settings: build command `npm run build`, output directory `dist`.

## Keyboard shortcuts

| Shortcut       | Action                        |
| -------------- | ----------------------------- |
| `Ctrl/Cmd + O` | Open a file                   |
| `Ctrl/Cmd + Shift + O` | Open a folder         |
| `Esc`          | Close settings / diagram view |

In the full-screen diagram viewer: scroll or `+` / `-` to zoom, drag to pan,
double-click to toggle fit/zoom, `0` to fit, `1` for actual size.

## Tech stack

Vite · React · TypeScript · Tailwind CSS v4 · `react-markdown` (+ `remark-gfm`,
`rehype-highlight`, `rehype-slug`) · `mermaid` · `lucide-react`

## Project structure

```
src/
├─ App.tsx                 # shell, document + settings state
├─ index.css               # theme tokens, prose + code theming, print styles
├─ components/
│  ├─ TopBar.tsx           # toolbar and reading-progress bar
│  ├─ EmptyState.tsx       # drop zone + paste box
│  ├─ FolderPanel.tsx      # sidebar listing the .md files of an opened folder
│  ├─ MarkdownView.tsx     # markdown rendering + code blocks
│  ├─ Mermaid.tsx          # lazy-loaded diagram renderer
│  ├─ SettingsPanel.tsx    # customization controls
│  └─ Toc.tsx              # table of contents with scroll-spy
├─ hooks/useLocalStorage.ts
└─ lib/{settings,sample,reader-theme,folder}.ts
```
