import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@/domain", replacement: path.resolve(__dirname, "./domain") },
      { find: "@/features", replacement: path.resolve(__dirname, "./features") },
      { find: "@", replacement: path.resolve(__dirname, "./app") },
    ],
  },
  test: {
    include: ["**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules", "dist"],

    globals: true,

    environment: "jsdom",
    fileParallelism: false,

    passWithNoTests: true,
  },
});
