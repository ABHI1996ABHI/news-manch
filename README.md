# The Daily Chronicle — Next.js + Firebase News Website & Admin CMS

A modern, SEO-ready editorial news website and Newsroom Admin CMS built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Firebase (Cloud Firestore + Firebase Authentication)**.

## Features Included

- **Newsroom Admin CMS (`/admin`)**:
  - **Firebase Authentication (`/admin/login`)**: Email/Password sign-in via Firebase Auth (with automatic local preview fallback before `.env.local` Firebase keys are configured).
  - **Overview Dashboard (`/admin`)**: Real-time story metrics (Total, Published, Drafts, Breaking Alerts), Active Front-Page Lineup monitor, Coverage by Desk breakdown, and 1-click **Seed 14 Starter Articles to Firestore**.
  - **Articles Manager (`/admin/articles`)**: Search and filter by status (`Published` / `Draft`), desk, or placement, plus 1-click inline toggles for **Published/Draft**, **★ Lead Hero**, **◆ Sub-Hero**, and **⚡ Breaking News Ticker**.
  - **Rich Text WYSIWYG Editor (`/admin/articles/new` & `/admin/articles/[id]/edit`)**: Formatting toolbar (`Body`, `H2`, `H3`, `Bold`, `Italic`, `Underline`, `Pull Quote`, `Lists`, `Links`), cover illustration picker or custom image URL, word count & reading time estimator, and real-time **Editor / Split View / Live Broadsheet Preview** switcher.
- **Broadsheet Public Newspaper (`/`, `/category/[slug]`, `/article/[slug]`)**:
  - Live Breaking News Ticker driven dynamically by CMS `isBreaking` toggles.
  - Asymmetric front-page Hero stories, Latest Dispatches, Most Read sidebar, and Section Spotlights.
  - Sanitized Rich Text HTML rendering with broadsheet drop-cap typography and pull quotes.

## Connecting Your Firebase Project

1. In the [Firebase Console](https://console.firebase.google.com/), create a project and add a **Web App**.
2. Enable **Authentication → Sign-in method → Email/Password**, and add your admin user email & password under the **Users** tab.
3. Enable **Firestore Database** and publish the security rules in `firestore.rules`.
4. Copy `.env.example` to `.env.local` and fill in your Firebase Web App config:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   NEXT_PUBLIC_FIREBASE_APP_ID=...
   ```
5. Start the dev server (`npm run dev`), sign in at `/admin/login`, and click **Seed 14 Starter Articles** on `/admin` to populate your Firestore `articles` collection.

## Development Workflow & Deployment

- Use the Node version in `.nvmrc` (`nvm use`) and install with `npm ci`.
- Run `npm run check` (lint, type-check, build) before opening a pull request.
- **Stage 1 (`staging` branch)**: Merge feature PRs into `staging` to run CI and deploy to Staging Firebase (`theunfilttered-staging`).
- **Stage 2 (`main` branch)**: Promote `staging` → `main` via PR to run CI and deploy to Main/Production Firebase (`theunfilttered`).

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for environments, GitHub Environment setup, secrets, and rollback steps.
