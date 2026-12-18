import { additionalPackages, aptGet } from "@trigger.dev/build/extensions/core";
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
      // Crawlee loads Playwright dynamically, outside the task import graph.
      // Include the runtime package alongside the Chromium binary.
      additionalPackages({ packages: ["playwright"] }),
      playwright({ browsers: ["chromium"] }),
    ],
    external: ["playwright", "playwright-core", "crawlee", "@crawlee/*"],
  },
});
