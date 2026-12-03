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
        "Name=裁ち落としガイド",
        "Author=sushichan044",
        "Target-App=InDesign",
        `Version=${packageJson.version}`,
        "Meta-URL=https://github.com/sushichan044/adobe-scripts/tree/main/packages/indesign/bleed-guides",
        "Description-BEGIN",
        "表示中のスプレッドの裁ち落とし位置にガイドを作成します。",
        "Description-END",
        "SCRIPTMETA-END",
        "*/",
      ].join("\n"),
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
