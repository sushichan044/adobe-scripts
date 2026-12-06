import { Rolldown } from "vite-plus/pack";
import type { TsdownPlugin } from "vite-plus/pack";

type SupportedHost = "photoshop" | "indesign";

const extensions = {
  photoshop: ".psjs",
  indesign: ".idjs",
} as const satisfies Record<SupportedHost, `.${string}`>;

type Options = {
  host: SupportedHost;
};

export const uxpScript = (options: Options): TsdownPlugin => {
  const { host } = options;
  const hostModules = new Set([host, "uxp"]);

  return {
    name: "sushichan044:uxp-script",
    tsdownConfig: () => {
      return {
        format: "esm",
        platform: "neutral",
        dts: false,
        outExtensions: () => ({ js: extensions[host] }),
        deps: {
          neverBundle: Array.from(hostModules),
        },
        // https://developer.adobe.com/uxp/guides/how-to/typescript/#use-typescript-with-a-build-step
        target: "ES2020",
        suppressWarnings: [
          // https://developer.adobe.com/indesign/uxp/scripts/concepts/global-await
          /Top-level await is not available in the configured target environment/,
        ],
      };
    },
    resolveId(source) {
      if (hostModules.has(source)) {
        return { id: source, external: true };
      }
      return null;
    },
    renderChunk(code) {
      const output = new Rolldown.RolldownMagicString(code);
      for (const statement of this.parse(code).body) {
        if (statement.type.startsWith("Export")) {
          this.error("UXP scripts cannot contain exports. Remove exports from the script entry.");
        }
        if (statement.type !== "ImportDeclaration") {
          continue;
        }

        if (!hostModules.has(statement.source.value)) {
          this.error(`Cannot leave external module ${statement.source.value} in a UXP script.`);
        }

        const requireHost = `require(${JSON.stringify(statement.source.value)})`;
        const bindings: string[] = [];
        const properties: string[] = [];
        for (const specifier of statement.specifiers) {
          if (specifier.type === "ImportNamespaceSpecifier") {
            bindings.push(`const ${specifier.local.name} = ${requireHost};`);
            continue;
          }

          const local = specifier.local.name;
          if (specifier.type === "ImportDefaultSpecifier") {
            properties.push(`default: ${local}`);
          } else if (specifier.imported.type === "Identifier") {
            const imported = specifier.imported.name;
            properties.push(imported === local ? local : `${imported}: ${local}`);
          } else {
            properties.push(`${JSON.stringify(specifier.imported.value)}: ${local}`);
          }
        }
        if (properties.length > 0) {
          bindings.push(`const { ${properties.join(", ")} } = ${requireHost};`);
        }
        output.overwrite(statement.start, statement.end, bindings.join("\n") || `${requireHost};`);
      }

      return output.hasChanged() ? output : null;
    },
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((item) => item.type === "chunk");
      if (chunks.length !== 1 || chunks[0]?.dynamicImports.length) {
        this.error("A UXP script must build to a single file without dynamic imports.");
      }
    },
  };
};
