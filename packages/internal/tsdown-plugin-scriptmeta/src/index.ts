import { readFile, writeFile } from "node:fs/promises";

import { scriptMetaBanner, scriptMetaDist } from "@sushichan044/scriptmeta";
import type { TsdownPlugin } from "vite-plus/pack";

export function scriptMetaPack(pkg: unknown, packageRoot: string): TsdownPlugin {
  const banner = scriptMetaBanner(pkg);
  const distribution = scriptMetaDist(pkg);
  const output = new URL("./SCRIPTMETA.txt", packageRoot);
  return {
    name: "sushichan044:scriptmeta",
    tsdownConfig() {
      return { banner };
    },
    async writeBundle() {
      const current = await readFile(output, "utf8");
      if (current !== distribution) await writeFile(output, distribution);
    },
  };
}
