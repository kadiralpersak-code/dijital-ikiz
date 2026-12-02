import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  // Next.js gibi otomatik JSX dönüşümü (PDF rapor bileşeni için)
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
