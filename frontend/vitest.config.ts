import { defineConfig } from "vitest/config";
// Unit tests for plain logic in src/lib. Browser flows are covered by Playwright (e2e/).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
