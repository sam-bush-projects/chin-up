import { defineConfig } from "vitest/config";

export default defineConfig({
  // The harness e2e tests run this package in a repo copy whose node_modules is a folder of links.
  // Without this, Vite refuses to load the network guard from outside that copy.
  server: { fs: { strict: false } },
  test: {
    environment: "happy-dom",
    include: ["test/**/*.test.ts"],
    exclude: ["test/**/*.e2e.test.ts", "test/**/*.int.test.ts"],
    setupFiles: ["@ai-bootstrap/test-utils/network-guard"],
  },
});
