import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  test: {
    name: "product-service",

    environment: "node",

    globals: false,

    include: ["tests/**/*.test.ts"],

    clearMocks: true,

    restoreMocks: true,

    testTimeout: 10000,

    coverage: {
      provider: "v8",

      reporter: ["text", "html", "json-summary"],

      reportsDirectory: "./coverage",

      include: [
        "src/validators/**/*.ts",
        "src/errors/**/*.ts",
        "src/lib/**/*.ts",
        "src/services/**/*.ts",
        "src/app/api/**/*.ts",
      ],

      exclude: [
        "src/generated/**",
        "**/*.d.ts",
      ],
    },
  },
});