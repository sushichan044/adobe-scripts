import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: [
    {
      clean: true,
      deps: { neverBundle: ["indesign", "uxp"] },
      dts: false,
      entry: ["src/indesign-guides-on-bleed.ts"],
      format: "cjs",
      minify: false,
      outExtensions: () => ({ js: ".idjs" }),
      platform: "neutral",
      sourcemap: false,
      treeshake: true,
      target: "ES2020",
    },
  ],
});
