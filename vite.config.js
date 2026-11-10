import { defineConfig } from "vite";

export default defineConfig({
  root: "game",
  // GitHub Pages uses an absolute repository path; packaged Android assets must be relative.
  base: process.env.CAPACITOR_BUILD === "true" ? "./" : "/PsychGame/",
  build: {
    rollupOptions: {
      input: {
        game: "game/index.html",
        clinician: "game/clinician.html"
      }
    },
    outDir: "../dist",
    emptyOutDir: true
  }
});
