# Switching the full-site crawler

Trigger.dev is the default. Leave BACKGROUND_PROVIDER unset or set it to trigger with TRIGGER_SECRET_KEY on the app. Manual and weekly checks share this selection. The public audit and quick check remain synchronous. A missing or invalid configuration disables background dispatch and logs an error for unknown or incomplete Cloud Run settings. No automatic cross-provider retry occurs.

## Prepare Google Cloud in staging

1. Build from the repository root with `docker build --platform linux/amd64 -f deploy/cloud-run/Dockerfile -t seofonic-worker .`. Push the image to your private Artifact Registry. Enable Cloud Run, Cloud Tasks, IAM Credentials and Security Token Service APIs.
2. Deploy as a **private** Cloud Run service with IAM invocation checks enabled. Allow only the dedicated task invoker service account. Never allow unauthenticated invocation. The worker relies on Cloud Run to verify OIDC before forwarding HTTP requests. Task headers and hashes are for correlation only. Use a separate, minimally privileged runtime identity. Supply SUPABASE_URL and SUPABASE_SECRET_KEY through runtime configuration and Secret Manager along with any optional analysis credentials used by the existing worker. Use an isolated staging database for validation.
3. Start with one request per instance, zero minimum instances, two maximum instances, one CPU, 2 GiB RAM and a 930 second request timeout. Use a dedicated queue in the same region with two concurrent dispatches, two total attempts and a minimum retry backoff of 10 seconds. The task deadline is 960 seconds. The handler acknowledges saved terminal errors and stale requests and returns HTTP 503 for transient exceptions.
4. Configure [Vercel workload identity federation](https://vercel.com/docs/oidc/gcp) using the allowed audience matching the default Vercel token. Restrict impersonation to the exact team, project and deployment environment. Grant the federated principal Workload Identity User on the enqueuer account. Grant this account Cloud Tasks Enqueuer on that queue and Service Account User on the dedicated invoker. Grant the invoker Cloud Run Invoker only on the private worker. Keep the Cloud Tasks service agent role intact. The invoker must belong to the queue project.
5. Set the following server variables in the staging app. Use the bare service origin with no trailing slash. No Google private keys are required.

```dotenv
GCP_TASKS_QUEUE=projects/PROJECT_ID/locations/REGION/queues/QUEUE_ID
GCP_RUN_ORIGIN=https://SERVICE-HASH.run.app
GCP_TASKS_INVOKER=invoker@PROJECT_ID.iam.gserviceaccount.com
GCP_TASKS_ENQUEUER=enqueuer@PROJECT_ID.iam.gserviceaccount.com
GCP_WIF_AUDIENCE=//iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL_ID/providers/PROVIDER_ID
BACKGROUND_PROVIDER=cloud-run
```

## Test and switch

Redeploy staging. Verify anonymous POSTs fail at Cloud Run IAM. Run a manual check and a scheduled check in separate workspaces. Verify one task per request, successful retry on a transient failure, completed analysis with matching page count and cleared checkpoints. Verify no new Trigger runs for the staging app. Monitor failed requests, retries, queue age and memory. Keep queue wait below the application's 30 minute expiry.

Only after staging passes, provision production separately and change BACKGROUND_PROVIDER on the production app. Keep the previous worker available until its queue drains. To roll back, restore trigger and redeploy the app with its original key. Let accepted Google tasks finish. Avoid resubmitting in-flight requests.
