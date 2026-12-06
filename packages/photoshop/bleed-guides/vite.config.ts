import { scriptMetaPack } from "@sushichan044/tsdown-plugin-scriptmeta";
import { uxpScript } from "@sushichan044/tsdown-plugin-uxp-script";
import { defineConfig } from "vite-plus";

import packageJson from "./package.json" with { type: "json" };

export default defineConfig({
  pack: [
    {
      plugins: [uxpScript({ host: "photoshop" }), scriptMetaPack(packageJson, import.meta.url)],
      deps: { onlyBundle: ["valibot"] },
      entry: ["src/sushichan044-photoshop-bleed-guides.ts"],
      target: "ES2022",
      publint: true,
    },
  ],
});
