import { playwright } from "@trigger.dev/build/extensions/playwright";
import { defineConfig } from "@trigger.dev/sdk";

// Seofonic's background jobs. Set TRIGGER_PROJECT_REF to the project ref from
// the Trigger.dev dashboard (it starts with "proj_") before deploying.
export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF ?? "proj_set_TRIGGER_PROJECT_REF",
  dirs: ["./src/trigger"],
  maxDuration: 900,
  build: {
    extensions: [playwright({ browsers: ["chromium"] })],
    external: ["playwright", "playwright-core", "crawlee", "@crawlee/*"],
  },
});
