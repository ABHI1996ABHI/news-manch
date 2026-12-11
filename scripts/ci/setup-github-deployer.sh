#!/usr/bin/env bash
# One-time setup per Firebase project: lets GitHub Actions deploy to it using
# Workload Identity Federation (short-lived tokens, no service-account keys).
#
# Usage (needs gcloud, logged in as a project Owner):
#   bash scripts/ci/setup-github-deployer.sh <firebase-project-id> <github-owner/repo>
#
# Example:
#   bash scripts/ci/setup-github-deployer.sh theunfilttered-staging theunfilteredmanch/news-manch
#   bash scripts/ci/setup-github-deployer.sh theunfilttered         theunfilteredmanch/news-manch
#
# Safe to re-run: existing resources are reused.
set -euo pipefail

PROJECT_ID="${1:?usage: $0 <firebase-project-id> <github-owner/repo>}"
REPO="${2:?usage: $0 <firebase-project-id> <github-owner/repo>}"

SA_NAME="github-deployer"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
POOL_ID="github"
PROVIDER_ID="github-oidc"

gc() { gcloud --project "$PROJECT_ID" --quiet "$@"; }

echo "==> Enabling required APIs on $PROJECT_ID"
gc services enable \
  iam.googleapis.com \
  iamcredentials.googleapis.com \
  sts.googleapis.com \
  cloudresourcemanager.googleapis.com \
  firebase.googleapis.com \
  firebaseapphosting.googleapis.com \
  firestore.googleapis.com \
  firebaserules.googleapis.com \
  cloudbuild.googleapis.com \
  run.googleapis.com \
  secretmanager.googleapis.com \
  storage.googleapis.com

PROJECT_NUMBER="$(gc projects describe "$PROJECT_ID" --format='value(projectNumber)')"

echo "==> Service account $SA_EMAIL"
if ! gc iam service-accounts describe "$SA_EMAIL" >/dev/null 2>&1; then
  gc iam service-accounts create "$SA_NAME" \
    --display-name "GitHub Actions deployer (${REPO})"
fi

# Least privilege needed to deploy App Hosting from source and Firestore rules/indexes.
ROLES=(
  roles/firebaseapphosting.admin        # create builds and rollouts
  roles/firebaserules.admin             # release firestore.rules
  roles/datastore.indexAdmin            # sync firestore.indexes.json
  roles/storage.admin                   # upload source archive to the App Hosting bucket
  roles/iam.serviceAccountUser          # act as the App Hosting runtime service account
  roles/serviceusage.serviceUsageConsumer
  roles/firebase.viewer                 # project lookup by firebase-tools
)
for role in "${ROLES[@]}"; do
  echo "    granting $role"
  gc projects add-iam-policy-binding "$PROJECT_ID" \
    --member "serviceAccount:${SA_EMAIL}" --role "$role" \
    --condition=None >/dev/null
done

echo "==> Workload Identity pool '$POOL_ID'"
if ! gc iam workload-identity-pools describe "$POOL_ID" --location global >/dev/null 2>&1; then
  gc iam workload-identity-pools create "$POOL_ID" \
    --location global --display-name "GitHub Actions"
fi

echo "==> OIDC provider '$PROVIDER_ID' (only accepts tokens from $REPO)"
if ! gc iam workload-identity-pools providers describe "$PROVIDER_ID" \
    --location global --workload-identity-pool "$POOL_ID" >/dev/null 2>&1; then
  gc iam workload-identity-pools providers create-oidc "$PROVIDER_ID" \
    --location global \
    --workload-identity-pool "$POOL_ID" \
    --display-name "GitHub OIDC" \
    --issuer-uri "https://token.actions.githubusercontent.com" \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.environment=assertion.environment,attribute.ref=assertion.ref" \
    --attribute-condition "assertion.repository == '${REPO}'"
fi

echo "==> Allowing $REPO to impersonate $SA_EMAIL"
gc iam service-accounts add-iam-policy-binding "$SA_EMAIL" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/attribute.repository/${REPO}" \
  >/dev/null

cat <<OUT

Done. Add these as Variables on the matching GitHub Environment
(repo Settings -> Environments -> staging or production -> Environment variables):

  GCP_WORKLOAD_IDENTITY_PROVIDER = projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/providers/${PROVIDER_ID}
  GCP_SERVICE_ACCOUNT            = ${SA_EMAIL}
  APP_URL                        = <the backend URL shown in Firebase console -> App Hosting>
OUT
