import { Rolldown } from "vite-plus/pack";
import { describe, expect, it } from "vite-plus/test";

import { uxpScript } from "./index";

async function bundle(source: string, host: "photoshop" | "indesign" = "photoshop") {
  const build = await Rolldown.rolldown({
    input: "entry",
    external: ["unknown"],
    plugins: [
      {
        name: "fixture",
        resolveId(id) {
          if (id === "entry") return id;
          return null;
        },
        load(id) {
          if (id === "entry") return source;
          return null;
        },
      },
      uxpScript({ host }),
    ],
  });
  try {
    return await build.generate({ format: "esm" });
  } finally {
    await build.close();
  }
}

describe("uxpScript", () => {
  it.each(["photoshop", "indesign"] as const)(
    "preserves host path bindings for %s",
    async (host) => {
      const result = await bundle("consume(__dirname, __filename);", host);
      expect(result.output[0].code).toContain("consume(__dirname, __filename)");
    },
  );

  it.each(["photoshop", "indesign"] as const)("preserves global await for %s", async (host) => {
    const result = await bundle(
      `import { app } from "${host}"; import { script } from "uxp"; await app.run(script);`,
      host,
    );
    expect(result.output).toHaveLength(1);
    const code = result.output[0];
    expect(code.code).toContain(`require("${host}")`);
    expect(code.code).toContain('require("uxp")');
    expect(code.code).toContain("await app.run(script)");
    expect(code.code).not.toMatch(/^\s*(?:import|export)\s/m);
  });

  it("rejects external imports that cannot be included in the script", async () => {
    await expect(bundle('import { x } from "unknown"; console.log(x);')).rejects.toThrow(
      /external module unknown/,
    );
  });

  it("rejects entry exports", async () => {
    await expect(bundle("export const value = 1;")).rejects.toThrow(/cannot contain exports/);
  });

  it("rejects dynamic imports", async () => {
    await expect(bundle('await import("unknown");')).rejects.toThrow(
      /single file without dynamic imports/,
    );
  });
});
