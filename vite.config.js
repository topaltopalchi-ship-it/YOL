import { defineConfig } from "vite";

const clinicBuild = process.env.YOL_VARIANT !== "public";

export default defineConfig({
  root: "game",
  // GitHub Pages uses an absolute repository path; packaged Android assets must be relative.
  base: process.env.CAPACITOR_BUILD === "true" ? "./" : "/PsychGame/",
  plugins: [{
    name: "yol-product-variant",
    transformIndexHtml(html) {
      if (clinicBuild) return html;
      // Public store build must not expose a clinician-panel entry point.
      return html.replace(/\s*<div><a id="pg-entry-specialist"[\s\S]*?<\/div>\s*/, "\n");
    }
  }],
  build: {
    rollupOptions: {
      input: clinicBuild
        ? { game: "game/index.html", clinician: "game/clinician.html" }
        : { game: "game/index.html" }
    },
    outDir: "../dist",
    emptyOutDir: true
  }
});
