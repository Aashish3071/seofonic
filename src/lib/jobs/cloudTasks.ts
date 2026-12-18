import { z } from "zod";
import { cloudTaskId, type BackgroundProvider } from "./contract";

const account = z.string().regex(/^[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com$/);
export const cloudTasksConfig = z.object({
  GCP_TASKS_QUEUE: z.string().regex(/^projects\/[a-z0-9-]+\/locations\/[a-z0-9-]+\/queues\/[a-zA-Z0-9_-]+$/),
  GCP_RUN_ORIGIN: z.string().regex(/^https:\/\/[a-z0-9.-]+\.run\.app$/),
  GCP_TASKS_INVOKER: account,
  GCP_TASKS_ENQUEUER: account,
  GCP_WIF_AUDIENCE: z.string().regex(/^\/\/iam\.googleapis\.com\/projects\/\d+\/locations\/global\/workloadIdentityPools\/[\w-]+\/providers\/[\w-]+$/),
});
type Config = z.infer<typeof cloudTasksConfig>;

async function token(config: Config) {
  const [{ ExternalAccountClient }, { getVercelOidcToken }] = await Promise.all([
    import("google-auth-library"), import("@vercel/oidc"),
  ]);
  const auth = ExternalAccountClient.fromJSON({
    type: "external_account",
    audience: config.GCP_WIF_AUDIENCE,
    subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
    token_url: "https://sts.googleapis.com/v1/token",
    service_account_impersonation_url:
      `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${config.GCP_TASKS_ENQUEUER}:generateAccessToken`,
    subject_token_supplier: { getSubjectToken: () => getVercelOidcToken() },
  });
  const access = await auth?.getAccessToken();
  if (!access?.token) throw new Error("Unable to authorize task submission.");
  return access.token;
}

export function cloudTasksProvider(config: Config, authorize = token, send = fetch): BackgroundProvider {
  return {
    async enqueue(message) {
      const id = cloudTaskId(message);
      const parent = config.GCP_TASKS_QUEUE;
      const task = {
        name: `${parent}/tasks/${id}`,
        dispatchDeadline: "960s",
        httpRequest: {
          httpMethod: "POST",
          url: config.GCP_RUN_ORIGIN + "/crawl",
          headers: { "Content-Type": "application/json" },
          oidcToken: { serviceAccountEmail: config.GCP_TASKS_INVOKER, audience: config.GCP_RUN_ORIGIN },
          body: Buffer.from(JSON.stringify(message)).toString("base64"),
        },
      };
      const response = await send(`https://cloudtasks.googleapis.com/v2/${parent}/tasks`, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(10000),
        headers: { Authorization: "Bearer " + await authorize(config), "Content-Type": "application/json" },
        body: JSON.stringify({ task }),
      });
      if (response.status === 409) {
        const body = await response.json();
        if (body?.error?.status === "ALREADY_EXISTS") return { id };
      }
      if (!response.ok) throw new Error(`Cloud Tasks rejected the request (${response.status}).`);
      return { id };
    },
  };
}
