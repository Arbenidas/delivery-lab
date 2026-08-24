#!/usr/bin/env bash
set -euo pipefail
: "${GCP_PROJECT_ID:?Define GCP_PROJECT_ID}"
region="us-central1"
echo "Se eliminarán el servicio Cloud Run y el repositorio Artifact Registry del proyecto $GCP_PROJECT_ID."
gcloud run services delete delivery-readiness-api --project "$GCP_PROJECT_ID" --region "$region" --quiet
gcloud artifacts repositories delete delivery --project "$GCP_PROJECT_ID" --location "$region" --quiet
echo "Las service accounts, WIF y el presupuesto se conservan para inspección. Elimínalos solo después de revisar sus dependencias."
