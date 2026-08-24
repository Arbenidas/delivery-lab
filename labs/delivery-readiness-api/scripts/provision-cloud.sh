#!/usr/bin/env bash
set -euo pipefail

: "${GCP_PROJECT_ID:?Define GCP_PROJECT_ID}"
: "${GITHUB_REPOSITORY:?Define GITHUB_REPOSITORY como owner/repo}"
: "${BILLING_ACCOUNT_ID:?Define BILLING_ACCOUNT_ID}"

region="us-central1"
pool="github-delivery"
provider="github-main"
deploy_sa="delivery-deployer"
runtime_sa="delivery-runtime"

gcloud config set project "$GCP_PROJECT_ID"
project_number="$(gcloud projects describe "$GCP_PROJECT_ID" --format='value(projectNumber)')"

gcloud services enable run.googleapis.com artifactregistry.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com billingbudgets.googleapis.com
gcloud artifacts repositories describe delivery --location "$region" >/dev/null 2>&1 || gcloud artifacts repositories create delivery --repository-format docker --location "$region" --description "Delivery Lab artifacts"

for name in "$deploy_sa" "$runtime_sa"; do
  gcloud iam service-accounts describe "${name}@${GCP_PROJECT_ID}.iam.gserviceaccount.com" >/dev/null 2>&1 || gcloud iam service-accounts create "$name"
done

deploy_email="${deploy_sa}@${GCP_PROJECT_ID}.iam.gserviceaccount.com"
runtime_email="${runtime_sa}@${GCP_PROJECT_ID}.iam.gserviceaccount.com"
for role in roles/run.developer roles/run.invoker roles/artifactregistry.writer; do
  gcloud projects add-iam-policy-binding "$GCP_PROJECT_ID" --member "serviceAccount:${deploy_email}" --role "$role" --condition=None
done
gcloud iam service-accounts add-iam-policy-binding "$runtime_email" --member "serviceAccount:${deploy_email}" --role roles/iam.serviceAccountUser
gcloud iam service-accounts add-iam-policy-binding "$deploy_email" --member "serviceAccount:${deploy_email}" --role roles/iam.serviceAccountOpenIdTokenCreator

gcloud iam workload-identity-pools describe "$pool" --location global >/dev/null 2>&1 || gcloud iam workload-identity-pools create "$pool" --location global --display-name "GitHub Delivery Lab"
gcloud iam workload-identity-pools providers describe "$provider" --workload-identity-pool "$pool" --location global >/dev/null 2>&1 || gcloud iam workload-identity-pools providers create-oidc "$provider" \
  --workload-identity-pool "$pool" --location global \
  --issuer-uri "https://token.actions.githubusercontent.com" \
  --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition "assertion.repository=='${GITHUB_REPOSITORY}' && assertion.ref=='refs/heads/main'"
principal="principalSet://iam.googleapis.com/projects/${project_number}/locations/global/workloadIdentityPools/${pool}/attribute.repository/${GITHUB_REPOSITORY}"
gcloud iam service-accounts add-iam-policy-binding "$deploy_email" --member "$principal" --role roles/iam.workloadIdentityUser

gcloud billing budgets create --billing-account "$BILLING_ACCOUNT_ID" --display-name "Delivery Lab USD 5" --budget-amount 5USD --threshold-rule percent=0.50 --threshold-rule percent=0.90 --threshold-rule percent=1.00 || true

echo "Configura estas variables en GitHub:"
echo "GCP_PROJECT_ID=$GCP_PROJECT_ID"
echo "GCP_DEPLOY_SERVICE_ACCOUNT=$deploy_email"
echo "GCP_RUNTIME_SERVICE_ACCOUNT=$runtime_email"
echo "GCP_WORKLOAD_IDENTITY_PROVIDER=projects/${project_number}/locations/global/workloadIdentityPools/${pool}/providers/${provider}"
echo "Las alertas de presupuesto informan; no detienen el gasto automáticamente."
