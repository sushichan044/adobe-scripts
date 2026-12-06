import { scriptMetaPack } from "@sushichan044/tsdown-plugin-scriptmeta";
import { uxpScript } from "@sushichan044/tsdown-plugin-uxp-script";
import { defineConfig } from "vite-plus";

import packageJson from "./package.json" with { type: "json" };

export default defineConfig({
  pack: [
    {
      clean: true,
      plugins: [uxpScript({ host: "photoshop" }), scriptMetaPack(packageJson, import.meta.url)],
      deps: { onlyBundle: ["valibot"] },
      entry: ["src/sushichan044-photoshop-bleed-guides.ts"],
      minify: false,
      sourcemap: false,
      treeshake: true,
      target: "ES2022",
    },
  ],
});
