import { scriptMetaPack } from "@sushichan044/tsdown-plugin-scriptmeta";
import { defineConfig } from "vite-plus";

import packageJson from "./package.json" with { type: "json" };

export default defineConfig({
  pack: [
    {
      clean: true,
      plugins: [scriptMetaPack(packageJson, import.meta.url)],
      deps: { neverBundle: ["indesign", "uxp"] },
      entry: ["src/sushichan044-indesign-bleed-guides.ts"],
      format: "cjs",
      minify: false,
      outExtensions: () => ({ js: ".idjs", dts: ".d.ts" }),
      platform: "neutral",
      sourcemap: false,
      treeshake: true,
      target: "ES2020",
      publint: true,
    },
  ],
});
