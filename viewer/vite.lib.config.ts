import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist-lib",
    emptyOutDir: true,
    lib: {
      entry: {
        index: fileURLToPath(new URL("src/index.ts", import.meta.url)),
        registry: fileURLToPath(new URL("src/registry.ts", import.meta.url)),
      },
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: ["three", /^three\/.*/],
      output: {
        // The finder carries the curated catalog and links. In a file of its own, a host that
        // only validates a manifest through the registry entry can leave it out of its bundle.
        manualChunks: (id) =>
          /\/src\/(finder|discovery|catalog|relationships|methods)\.ts$/.test(id) ? "finder" : undefined,
      },
    },
  },
});
