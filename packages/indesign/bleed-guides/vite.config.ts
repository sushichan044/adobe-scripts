import { scriptMetaPack } from "@sushichan044/tsdown-plugin-scriptmeta";
import { uxpScript } from "@sushichan044/tsdown-plugin-uxp-script";
import { defineConfig } from "vite-plus";

import packageJson from "./package.json" with { type: "json" };

export default defineConfig({
  pack: [
    {
      clean: true,
      plugins: [uxpScript({ host: "indesign" }), scriptMetaPack(packageJson, import.meta.url)],
      deps: { neverBundle: ["indesign", "uxp"] },
      entry: ["src/sushichan044-indesign-bleed-guides.ts"],
      minify: false,
      sourcemap: false,
      treeshake: true,
      target: "ES2020",
      publint: true,
    },
  ],
});
