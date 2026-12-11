# Deployment and CI/CD

This is how code gets from a laptop to readers. If you only read one section,
read **Day-to-day workflow**.

## How it fits together

```
feature branch ──PR──▶ main ──auto──▶ STAGING ──tag vX.Y.Z + approval──▶ PRODUCTION
      │                  │                │                                   │
   CI checks         CI checks      theunfilttered-staging              theunfilttered
 (must pass)       then deploy      Firebase App Hosting                Firebase App Hosting
```

| | Staging | Production |
|---|---|---|
| Firebase project (`.firebaserc` alias) | `theunfilttered-staging` (`staging`) | `theunfilttered` (`production`) |
| App Hosting backend | `news-web` | `news-web` |
| Deploys when | every merge to `main` | a `v*.*.*` tag on `main` is pushed **and** approved |
| Config file | `apphosting.staging.yaml` | `apphosting.production.yaml` |
| Firestore data and admin users | separate, safe to break | real |
| Instances | 0–2 (scales to zero) | 1–10 (one always warm) |

The two environments are separate Firebase projects, so staging can never
read or write production data, and each has its own admin users.

### Workflows (`.github/workflows/`)

- **`ci.yml`**: `npm ci`, lint, type-check, production build. Runs on every PR
  and before every deploy.
- **`staging.yml`**: on push to `main`, runs CI and then deploys to staging.
- **`production.yml`**: on a `v*.*.*` tag, checks that the tagged commit is on
  `main`, runs CI, waits for approval, then deploys to production.
- **`deploy.yml`**: the shared deploy steps. It authenticates to Google Cloud
  with Workload Identity Federation (no keys stored in GitHub), runs
  `firebase deploy --only apphosting,firestore`, then smoke-tests `/`,
  `/admin/login` and `/api/news`.

App Hosting builds the app on Google Cloud Build using `apphosting.yaml` plus
the environment's file, then rolls it out to Cloud Run.

## Day-to-day workflow

1. Branch from `main`: `git switch -c feat/short-description`
2. Before pushing, run `npm run check` (lint, type-check and build, the same
   checks CI runs).
3. Open a pull request into `main`. CI must pass and a teammate must approve.
4. Merge. Staging updates automatically in a few minutes; check it there.
5. To release, tag the commit on `main` that you verified on staging:

   ```bash
   git switch main && git pull
   git tag -a v1.2.0 -m "v1.2.0"
   git push origin v1.2.0
   ```

   A required reviewer approves the run under **Actions → Production**, and
   it deploys.

Nobody deploys from a laptop. All deploys go through the pipeline, so every
release is reviewed, reproducible and recorded.

### Rollback

Fastest: Firebase console → App Hosting → `news-web` → **Rollouts**, then roll
back to the previous rollout. This needs no rebuild.

Through the pipeline: **Actions → Production → Run workflow** and choose the
previous good tag under "Use workflow from". This rebuilds and redeploys that
version.

## Setting up a new machine

```bash
git clone git@github.com:theunfilteredmanch/news-manch.git
cd news-manch
nvm use              # Node version from .nvmrc (24); fnm/volta work too
npm ci               # exact versions from package-lock.json
cp .env.example .env.local
npm run dev
```

- `.npmrc` has `engine-strict=true`, so npm refuses to install on the wrong
  Node version. That is intended: every machine and CI then build the same way.
- `.gitattributes` stores every text file with LF line endings, so Windows and
  Mac machines produce the same diffs.
- With the Firebase keys in `.env.local` left empty, the app runs in local
  preview mode (`admin@chronicle.local` / `admin123`, articles saved to
  `.data/`). To work against real data, put the **staging** project's web
  config in `.env.local`, never production's.
- The Firebase CLI (`npm i -g firebase-tools`) is only needed for
  emulators or one-off admin tasks. Its default project is staging.

## Configuration and secrets

- **Public build-time config** (`NEXT_PUBLIC_*`, including the Firebase Web
  App config) lives in `apphosting.<env>.yaml` and is committed. These values
  ship to every browser anyway; Firestore rules and Firebase Auth protect the
  data.
- **Real secrets** (API keys for third-party services, tokens) never go in git
  or in GitHub. Store them in Cloud Secret Manager and reference them:

  ```bash
  firebase apphosting:secrets:set MY_SECRET --project staging
  firebase apphosting:secrets:set MY_SECRET --project production
  ```

  ```yaml
  # apphosting.yaml (or the env-specific file)
  env:
    - variable: MY_SECRET
      secret: MY_SECRET
  ```

- **Adding a new environment variable:** add it to `.env.example` (for local
  development), then to `apphosting.staging.yaml` and
  `apphosting.production.yaml`, in the same PR.
- **Preview login** is switched off automatically whenever Firebase is
  configured, which is always the case in staging and production. Admins sign
  in with Firebase Auth users created in each project's console.

## One-time setup (lead or project owner)

Do this once per environment, staging first.

### 1. Firebase projects

1. Create the staging project `theunfilttered-staging` in the Firebase
   console. If that ID is taken, use another and update `.firebaserc`,
   `apphosting.staging.yaml` and this file.
2. In **both** projects: upgrade to the **Blaze** plan (App Hosting requires
   it), add a **Web App**, enable **Authentication → Email/Password** and add
   the admin users, and create the Firestore database. See *Known issues*
   below about which database.
3. Create the App Hosting backend in each project, named `news-web`, in
   `us-central1` (near the `nam5` Firestore location):

   ```bash
   firebase apphosting:backends:create --backend news-web --primary-region us-central1 --project staging
   firebase apphosting:backends:create --backend news-web --primary-region us-central1 --project production
   ```

   If it asks to connect a GitHub repository, **don't**, or turn off automatic
   rollouts afterwards. The pipeline must be the only thing that deploys;
   otherwise App Hosting would also deploy production on every push to `main`.
4. In each backend's **Settings → Environment**, set the environment name to
   `staging` or `production`. This name selects which `apphosting.<env>.yaml`
   App Hosting reads.
5. Fill in every `REPLACE_ME` in `apphosting.staging.yaml` and
   `apphosting.production.yaml` from **Project settings → Your apps → Web
   app → Config**, plus the site URL. The deploy fails while any
   `REPLACE_ME` remains.

### 2. Let GitHub Actions deploy

With `gcloud` signed in as an Owner of each project:

```bash
bash scripts/ci/setup-github-deployer.sh theunfilttered-staging theunfilteredmanch/news-manch
bash scripts/ci/setup-github-deployer.sh theunfilttered         theunfilteredmanch/news-manch
```

The script creates a `github-deployer` service account with deploy-only
roles, and a Workload Identity provider that accepts tokens only from this
repository. It prints the values for the next step.

### 3. GitHub repository settings

**Settings → Environments**

- `staging`: deployment branches limited to `main`. Variables:
  `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_SERVICE_ACCOUNT`, `APP_URL`.
- `production`: **required reviewers** (at least one lead), deployment
  limited to **tags** matching `v*.*.*`, and the same three variables with the
  production values.

**Settings → Branches → add a rule for `main`**

- Require a pull request with at least 1 approval.
- Require the status check **Lint, type-check, build** to pass.
- Require branches to be up to date before merging.
- Block force pushes and deletions.

## Known issues to resolve

- **Firestore database mismatch.** `firebase.json` deploys rules and indexes
  to a database named `news-db`, but `src/lib/firebase.ts` calls
  `getFirestore(app)`, which uses the `(default)` database. As things stand,
  the security rules in this repo do not protect the database the app
  actually uses. Pick one: either change the code to
  `getFirestore(app, "news-db")`, or remove `"database"`, `"edition"` and
  `"location"` from `firebase.json` so the rules go to `(default)`. Do this
  before production holds real data.
- **`/api/admin/revalidate` has no authentication.** Anyone can trigger a
  cache purge. That doesn't leak data, but it is a cheap way to load the
  server. Fixing it means verifying the admin's Firebase ID token on the
  server (`firebase-admin`).

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `npm ci` fails with `EBADENGINE` | Wrong Node version. Run `nvm use`. |
| Deploy fails at "Check environment configuration" | Missing GitHub Environment variables, or `REPLACE_ME` left in `apphosting.<env>.yaml`. |
| Deploy fails at "Authenticate to Google Cloud" | The repo name passed to the setup script doesn't match exactly (it is case-sensitive), or the variables are on the wrong environment. |
| `Permission denied` during `firebase deploy` | Grant the missing role to `github-deployer@<project>.iam.gserviceaccount.com`. The error names the permission. |
| Site builds but shows mock data / preview login | `NEXT_PUBLIC_FIREBASE_*` are empty: the backend's environment name doesn't match the `apphosting.<env>.yaml` file name. |
| Smoke test fails right after deploy | Look at the rollout in Firebase console → App Hosting, and at Cloud Run logs. |
