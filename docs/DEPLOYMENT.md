# Deployment and CI/CD

This project uses a two-stage promotion pipeline across two isolated Firebase projects:

```
feature branch ──PR──▶ staging ──auto──▶ STAGING FIREBASE (theunfilttered-staging)
                          │
                         PR
                          │
                          ▼
                         main  ──auto──▶ MAIN / PRODUCTION FIREBASE (theunfilttered)
```

| Stage | Git Branch | GitHub Workflow | Firebase Project (`.firebaserc` alias) | App Hosting Config |
|---|---|---|---|---|
| **Stage 1: Staging** | `staging` | `staging.yml` | `theunfilttered-staging` (`staging`) | `apphosting.staging.yaml` |
| **Stage 2: Production** | `main` | `production.yml` | `theunfilttered` (`production`) | `apphosting.production.yaml` |
| **PR Quality Gate** | PRs → `staging` or `main` | `ci.yml` | — (build, lint, type-check, config validation) | — |

The two environments are completely separate Firebase projects (`news` Firestore databases (standard edition) and Firebase Auth user pools), so staging can never read or write production data.

## Day-to-day workflow

1. **Create a feature branch from `staging`:**
   ```bash
   git switch staging && git pull
   git switch -c feat/short-description
   ```
2. **Verify locally before pushing:**
   ```bash
   npm run lint && npm run typecheck
   ```
3. **Open a Pull Request into `staging`:**
   - `CI` (`ci.yml`) runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, and validates Firebase/App Hosting configs.
   - When merged into **`staging`**, `Staging` (`staging.yml`) builds and deploys automatically to **`theunfilttered-staging`**.
4. **Promote `staging` to `main` (Production):**
   - After verifying the build on staging, open a Pull Request from **`staging` → `main`**.
   - When merged into **`main`**, `Production` (`production.yml`) runs `CI` and deploys to **`theunfilttered`** (pausing first if you enabled required reviewers on the `production` GitHub Environment).

## Enabling Automatic Cloud Deployments

### 1. Firebase App Hosting Backends (One-Time Setup)

Firebase App Hosting requires the **Blaze** (pay-as-you-go) plan on both Firebase projects:
- Staging billing: https://console.firebase.google.com/project/theunfilttered-staging/overview?purchaseBillingPlan=metered
- Main/Production billing: https://console.firebase.google.com/project/theunfilttered/overview?purchaseBillingPlan=metered

Once Blaze is active, create the `news-web` App Hosting backend in each project (`us-central1`, colocated with `nam5` Firestore):

```bash
npx -y firebase-tools@latest apphosting:backends:create --backend news-web --app 1:1040116359494:web:bb2a288a0c2f770faf8547 --primary-region us-central1 --project theunfilttered-staging
npx -y firebase-tools@latest apphosting:backends:create --backend news-web --app 1:108208981778:web:0ef6acc8f63963d6aed5cb --primary-region us-central1 --project theunfilttered
```

*(Do not enable Firebase Console's built-in GitHub auto-rollout when creating the backend—let GitHub Actions remain the single orchestrator.)*

In each backend's **Firebase Console → App Hosting → `news-web` → Settings → Environment**, set the environment name to `staging` (on `theunfilttered-staging`) and `production` (on `theunfilttered`) so App Hosting merges `apphosting.staging.yaml` and `apphosting.production.yaml` respectively.

### 2. Connect GitHub Environments (`staging` and `production`)

Under **GitHub Repository → Settings → Environments**, create two environments: **`staging`** and **`production`**.

`deploy.yml` supports three ways to authenticate each environment (pick whichever fits your setup):

#### Option A — Keyless Workload Identity Federation (Recommended for teams)

Run once with `gcloud` signed in as project Owner:

```bash
bash scripts/ci/setup-github-deployer.sh theunfilttered-staging theunfilteredmanch/news-manch
bash scripts/ci/setup-github-deployer.sh theunfilttered         theunfilteredmanch/news-manch
```

Then set these **Environment Variables** on `staging` and `production`:
- `GCP_WORKLOAD_IDENTITY_PROVIDER`
- `GCP_SERVICE_ACCOUNT`
- `APP_URL` *(optional: public App Hosting URL for post-deploy smoke tests)*

#### Option B — Firebase CI Token (Quickest setup without `gcloud`)

Generate a CI token locally:

```bash
npx -y firebase-tools@latest login:ci
```

Save the printed token as an Environment Secret named **`FIREBASE_TOKEN`** on both the `staging` and `production` GitHub Environments (or as a Repository Secret).

#### Option C — Google Cloud Service Account JSON

Save a deployer service-account JSON key as an Environment Secret named **`GCP_SA_KEY`** on `staging` and `production`.

### 3. Recommended GitHub Branch Protection (`Settings → Branches`)

- **`staging`**: Require status check **Lint, type-check, build** before merging.
- **`main`**: Require Pull Request (from `staging`), require status check **Lint, type-check, build**, and optionally add required reviewers on the **`production`** GitHub Environment.

## Image uploads (Cloud Storage)

Admins upload cover and in-article images from the editor. Files go to
`article-images/{uid}/…` in the project's default bucket
(`<project>.firebasestorage.app`), are resized to WebP in the browser, and are
publicly viewable (not listable).

One-time setup per project (staging and production):

1. Firebase Console → **Storage** → **Get started** → location
   **us-central1** → start in **production mode**. CI deploys `storage.rules`
   on every push (`firebase deploy --only firestore,auth,storage`), so the
   bucket must exist first or the deploy step fails.
2. Upload rights come from `{admin, role}` custom claims, because Storage
   rules cannot read the named `news` database. The site syncs them from
   `admins/{email}` at every sign-in; `npm run admins:sync -- staging` (or
   `-- production`) is the manual fallback.

Rules tests (no data touched): `npm run test:rules`, `npm run test:storage-rules`.

## Newsroom team, two-step sign-in and passkeys

Owners manage people on **Admin → Team**: add an email with a role, change
roles, remove access, or reset someone's sign-in (lost phone). Roles:

| Role | Can do |
| --- | --- |
| Owner | Everything, including the Team page |
| Editor | Write, publish, schedule, delete; manage authors |
| Writer | Create and edit drafts only |

Every team action needs a **two-step session**: Google sign-in plus an
authenticator-app code (Firebase TOTP MFA), or a passkey. New members sign in
with Google and are sent to **Admin → Security** to set one up first. The
Firestore and Storage rules enforce this (`isStrongAuth()`), not just the UI.

How it fits together:

- `admins/{email}` holds `{ role, name, addedBy, addedAt }`. Only the server
  writes it (owner-only API routes using the Admin SDK); entries without a
  role count as owner.
- Passkeys: the server verifies the WebAuthn response
  (`src/lib/server/passkeys.ts`) and mints a Firebase custom token with
  `passkey: true`. Credentials live in `passkeys/{id}`, one-time challenges in
  `webauthnChallenges/{id}` (Firestore TTL on `expiresAt`). Both are
  server-only. Passkeys are bound to `NEXT_PUBLIC_SITE_URL`; when you add a
  custom domain, update that value (existing passkeys must be re-added).
- Removing someone deletes their entry, clears claims, revokes their sessions
  and deletes their passkeys.

One-time setup per project:

1. Turn on TOTP MFA (Identity Platform):
   `PATCH identitytoolkit.googleapis.com/admin/v2/projects/<id>/config?updateMask=mfa`
   with `{"mfa":{"state":"ENABLED","providerConfigs":[{"state":"ENABLED","totpProviderConfig":{"adjacentIntervals":5}}]}}`.
2. Let the App Hosting service account sign custom tokens: grant
   `roles/iam.serviceAccountTokenCreator` on
   `firebase-app-hosting-compute@<id>.iam.gserviceaccount.com` to itself.

Locked out? Another owner can reset your sign-in from the Team page. If no
owner can sign in, clear the factor from the Firebase Console
(Authentication → user → Multi-factor) or with the Admin SDK.

Tests: `npm run test:rules` (team roles and two-step cases included).
