import { photoshopUxp } from "@sushichan044/tsdown-plugin-photoshop-uxp";
import { scriptMetaPack } from "@sushichan044/tsdown-plugin-scriptmeta";
import { defineConfig } from "vite-plus";

import packageJson from "./package.json" with { type: "json" };

export default defineConfig({
  pack: [
    {
      clean: true,
      plugins: [photoshopUxp(), scriptMetaPack(packageJson, import.meta.url)],
      deps: { onlyBundle: ["valibot"] },
      dts: false,
      entry: ["src/sushichan044-photoshop-spine-guides.ts"],
      minify: false,
      outExtensions: () => ({ js: ".psjs" }),
      platform: "neutral",
      sourcemap: false,
      treeshake: true,
      // Photoshop UXP scripts support top-level await and provide their own require().
      format: "esm",
      target: "ES2022",
    },
  ],
});
