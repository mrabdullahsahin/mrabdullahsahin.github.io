# Abdullah Şahin

> abdullahsahin.org: Software engineer. Side projects and writing about what they teach me.

![Astro](https://img.shields.io/badge/Astro-v7-orange?style=flat-square&logo=astro)
![TypeScript](https://img.shields.io/badge/TypeScript-v5.0-blue?style=flat-square&logo=typescript)

Personal website built with **Astro** and **MDX**. Bilingual (EN/TR), static, deployed to GitHub Pages.

## Getting Started

### Prerequisites

- **Node.js** v24+
- **pnpm** v12 (pinned via `packageManager`)

### Installation

```bash
git clone https://github.com/mrabdullahsahin/mrabdullahsahin.github.io.git
cd mrabdullahsahin.github.io
pnpm install
pnpm dev
```

Site runs at `http://localhost:4321`.

To stop the development server, press `Ctrl + C` in the terminal.

The same tasks are available through `make`: `make dev` installs dependencies if needed and starts the server. Run `make help` to list every command.

## Pages

| Path | What it is |
| :--- | :--- |
| `/` | Numbers, timeline strip, projects, latest log entries, recent writing |
| `/projects/<name>` | Story, facts, log, related writing, GitHub code history |
| `/log` | Everything shipped, sold, shut down and learned |
| `/writing` | Essays |

## Images

- **Share images** (`/og/*.png`, 1200×630) are drawn at build time by `src/lib/og.ts` for the home, log and writing pages and for every project and post. Nothing to update by hand.
- **Icons** are generated from `public/abdullah-sahin-logo-black.svg` with `pnpm icons`.

## Content

Day-to-day content guide (Turkish), including the log: [`docs/ICERIK.md`](docs/ICERIK.md).

### Writing (`src/content/writing/`)

```mdx
---
title: 'English Title'
titleTr: 'Türkçe Başlık'
date: '2024-01-15'
category: 'engineering'
categoryTr: 'mühendislik'
readTime: 8
description: 'English description.'
descriptionTr: 'Türkçe açıklama.'
draft: false
---

import Lang from '../../components/Lang.astro'

<Lang lang="en">

English content...

</Lang>

<Lang lang="tr">

Türkçe içerik...

</Lang>
```

### Projects (`src/content/projects/`)

```mdx
---
name: 'Project Name'
years: '2023 →'
status: 'live'          # live | acquired | open-source | paused | sunset | failed
statusLabel: 'active'
statusLabelTr: 'aktif'
description: 'English description.'
descriptionTr: 'Türkçe açıklama.'
order: 1
draft: false
---

import Lang from '../../components/Lang.astro'

<Lang lang="en">

English project story...

</Lang>

<Lang lang="tr">

Türkçe proje hikayesi...

</Lang>
```

## Deployment

Push or merge to the `master` branch. GitHub Actions builds and deploys to GitHub Pages. It also rebuilds `master` daily to refresh GitHub statistics.

Workflow: `.github/workflows/gh-pages.yml`

## Scripts

| Script | Description |
| :--- | :--- |
| `pnpm dev` | Start local development server |
| `pnpm build` | Fetch GitHub stats and build for production |
| `pnpm stats` | Refresh GitHub stats only |
| `pnpm icons` | Regenerate icons from the logo |
| `pnpm preview` | Preview production build locally |
| `pnpm check` | Run Astro type checking |
