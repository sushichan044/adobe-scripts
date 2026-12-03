import * as v from "valibot";

const metadataValue = v.pipe(
  v.string(),
  v.check((input) => input.trim().length > 0, "Must not be blank"),
  v.check(
    (input) => !/[\r\n]|\*\//.test(input),
    "Must be a single line without a comment terminator",
  ),
  v.check(
    (input) => !/(?:SCRIPTMETA(?:-DIST)?|Description)-(?:BEGIN|END)/i.test(input),
    "Must not contain a metadata boundary",
  ),
);

const scriptPackageSchema = v.object({
  version: metadataValue,
  description: metadataValue,
  author: v.object({ name: metadataValue }),
  repository: v.object({ url: metadataValue, directory: metadataValue }),
  scriptmeta: v.object({ id: metadataValue, name: metadataValue, targetApp: metadataValue }),
});

function fields(input: unknown) {
  const result = v.safeParse(scriptPackageSchema, input);
  if (!result.success) {
    const errors = result.issues.map(
      (issue) => `${v.getDotPath(issue) ?? "package"}: ${issue.message}`,
    );
    throw new Error(`Invalid package metadata: ${errors.join("; ")}`);
  }
  const pkg = result.output;
  return {
    id: pkg.scriptmeta.id,
    name: pkg.scriptmeta.name,
    author: pkg.author.name,
    target: pkg.scriptmeta.targetApp,
    version: pkg.version,
    description: pkg.description,
    repository: pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, ""),
    directory: pkg.repository.directory,
  };
}

export function scriptMetaBanner(pkg: unknown): string {
  const meta = fields(pkg);
  return [
    "/*",
    "SCRIPTMETA-BEGIN",
    `Script-ID=${meta.id}`,
    `Name=${meta.name}`,
    `Author=${meta.author}`,
    `Target-App=${meta.target}`,
    `Version=${meta.version}`,
    `Meta-URL=${meta.repository}/blob/main/${meta.directory}/SCRIPTMETA.txt`,
    "Description-BEGIN",
    meta.description,
    "Description-END",
    "SCRIPTMETA-END",
    "*/",
  ].join("\n");
}

export function scriptMetaDist(pkg: unknown): string {
  const meta = fields(pkg);
  return [
    "x-release-please-start-version",
    "SCRIPTMETA-DIST-BEGIN",
    `Script-ID=${meta.id}`,
    `Version=${meta.version}`,
    "SCRIPTMETA-DIST-END",
    "x-release-please-end",
    "",
  ].join("\n");
}
