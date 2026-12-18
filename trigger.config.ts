import { aptGet } from "@trigger.dev/build/extensions/core";
import { playwright } from "@trigger.dev/build/extensions/playwright";
import { defineConfig } from "@trigger.dev/sdk";

// Seofonic's background jobs, in the Trigger.dev project "Seofonic".
export default defineConfig({
  project: "proj_qxdmygtqkymvgnjtcwfs",
  dirs: ["./src/trigger"],
  maxDuration: 900,
  build: {
    extensions: [
      // Crawlee runs ps to sample process memory in the Linux worker.
      aptGet({ packages: ["procps"] }),
      playwright({ browsers: ["chromium"] }),
    ],
    external: ["playwright", "playwright-core", "crawlee", "@crawlee/*"],
  },
});
