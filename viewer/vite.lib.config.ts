import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist-lib",
    emptyOutDir: true,
    lib: {
      entry: new URL("src/index.ts", import.meta.url).pathname,
      formats: ["es"],
      fileName: () => "index.js",
    },
    rollupOptions: {
      external: ["three", /^three\/.*/],
    },
  },
});
