import { defineConfig } from "vite";

export default defineConfig({
  root: "game",
  // GitHub Pages needs its repository path; Capacitor needs relative local asset paths.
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
