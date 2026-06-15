import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Standalone vitest config — intentionally does NOT load the react-router vite
// plugin (which transforms route modules). Domain logic and components are
// tested in isolation with a plain React + jsdom setup.
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["app/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "~": new URL("./app", import.meta.url).pathname,
    },
  },
});
