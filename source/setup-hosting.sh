#!/bin/bash
# Run once in Google Cloud Shell by a project owner. Lets the main branch of this GitHub repository publish the
# site to Firebase Hosting, and nothing else: no access to songs, members or sign-in. Safe to run again.
set -euo pipefail
P=church-songs-4b217 N=707990738530 REPO_ID=1511610269
SA=site-deploy@$P.iam.gserviceaccount.com
gcloud services enable firebasehosting.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project $P
gcloud iam service-accounts describe $SA --project $P >/dev/null 2>&1 || { gcloud iam service-accounts create site-deploy --display-name "GitHub 上線用" --project $P; sleep 15; }
for r in roles/firebasehosting.admin roles/serviceusage.apiKeysViewer; do
  gcloud projects add-iam-policy-binding $P --member "serviceAccount:$SA" --role $r --condition None --quiet >/dev/null
done
gcloud iam workload-identity-pools describe github --location global --project $P >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create github --location global --project $P
gcloud iam workload-identity-pools providers describe church-songs --workload-identity-pool github --location global --project $P >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc church-songs --workload-identity-pool github --location global --project $P \
    --issuer-uri https://token.actions.githubusercontent.com \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition "assertion.repository_id=='$REPO_ID' && assertion.ref=='refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding $SA --project $P --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository_id/$REPO_ID" >/dev/null
A=https://firebasehosting.googleapis.com/v1beta1/projects/$P/sites
H=(-H "Authorization: Bearer $(gcloud auth print-access-token)" -H "x-goog-user-project: $P")
curl -sf "${H[@]}" "$A/$P" >/dev/null || curl -sSf -X POST "${H[@]}" -H 'Content-Type: application/json' -d '{}' "$A?siteId=$P" >/dev/null
echo "完成：設定好了"
