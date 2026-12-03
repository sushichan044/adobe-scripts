import { Rolldown } from "vite-plus/pack";
import type { TsdownPlugin } from "vite-plus/pack";

export const photoshopUxp = (): TsdownPlugin => {
  return {
    name: "sushichan044:photoshop-uxp-host-modules",
    resolveId(source) {
      if (source === "photoshop" || source === "uxp") {
        return { id: source, external: true };
      }
      return null;
    },
    renderChunk(code) {
      const output = new Rolldown.RolldownMagicString(code);
      for (const statement of this.parse(code).body) {
        if (
          statement.type !== "ImportDeclaration" ||
          (statement.source.value !== "photoshop" && statement.source.value !== "uxp")
        ) {
          continue;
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
  };
};
