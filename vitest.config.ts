import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/stubs/server-only.js") } },
  test: {
    environment: "node",
    include: [process.env.VITEST_ALL === "1" ? "tests/**/*.test.ts" : "tests/unit/**/*.test.ts"],
    testTimeout: 20000,
  },
});
