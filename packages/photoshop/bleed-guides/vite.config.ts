import { photoshopUxp } from "@sushichan044/tsdown-plugin-photoshop-uxp";
import { defineConfig } from "vite-plus";

import packageJson from "./package.json" with { type: "json" };

export default defineConfig({
  pack: [
    {
      clean: true,
      banner: [
        "/*",
        "SCRIPTMETA-BEGIN",
        `Script-ID=${packageJson.scriptmeta.id}`,
        "Name=塗り足しガイド",
        "Author=sushichan044",
        "Target-App=Photoshop",
        `Version=${packageJson.version}`,
        "Meta-URL=https://github.com/sushichan044/adobe-scripts/tree/main/packages/photoshop/bleed-guides",
        "Description-BEGIN",
        "キャンバスの四辺から、指定した塗り足し幅だけ内側にガイドを追加します。",
        "Description-END",
        "SCRIPTMETA-END",
        "*/",
      ].join("\n"),
      plugins: [photoshopUxp()],
      deps: { onlyBundle: ["valibot"] },
      dts: false,
      entry: ["src/sushichan044-photoshop-bleed-guides.ts"],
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
