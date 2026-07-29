# Quran Learning Tracker

A calm, local-first daily habit app for Quran learning: Arabic root words, one Name of Allah, a short ayah reading session, and optional reflection.

**Live:** [quran-learning-tracker.vercel.app](https://quran-learning-tracker.vercel.app/)

## Features

- Daily plan with 3 core tasks + optional reflection
- Root-word library (~1,200+) and 99 Names with meanings/duas
- Streaks, history calendar, and simple stats
- Open suggested ayah ranges on [Quran.com](https://quran.com)
- Export / import JSON backups (all data stays in your browser)
- Installable PWA with offline-friendly caching

## Develop

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Build & preview

```bash
npm run build
npm run preview
```

## Deploy (Vercel)

The project is linked as `quran-learning-tracker`. After pushing to GitHub, Vercel deploys automatically. Or:

```bash
npx vercel --prod
```

## Data

- Progress is stored in `localStorage` under `quranLearningTracker.v1`
- Datasets live in `public/data/`
- Use **History → Export backup** before clearing browser data

## Stack

Vite, vanilla JS modules, static JSON, service worker PWA.
