import { describe, expect, it } from "vite-plus/test";

import { scriptMetaBanner, scriptMetaDist } from "./index";

const pkg = {
  version: "1.2.3",
  description: "Creates guides.",
  author: { name: "Author" },
  repository: { url: "git+https://github.com/example/scripts.git", directory: "packages/example" },
  scriptmeta: { id: "example.guides", name: "Guides", targetApp: "Photoshop" },
};

describe("scriptMetaBanner", () => {
  it("generates a SCRIPTMETA header from package metadata", () => {
    expect(scriptMetaBanner(pkg)).toMatchInlineSnapshot(`
      "/*
      SCRIPTMETA-BEGIN
      Script-ID=example.guides
      Name=Guides
      Author=Author
      Target-App=Photoshop
      Version=1.2.3
      Meta-URL=https://github.com/example/scripts/blob/main/packages/example/SCRIPTMETA.txt
      Description-BEGIN
      Creates guides.
      Description-END
      SCRIPTMETA-END
      */"
    `);
  });
});

describe("scriptMetaDist", () => {
  it("generates release-please-compatible distribution metadata", () => {
    expect(scriptMetaDist(pkg)).toMatchInlineSnapshot(`
      "x-release-please-start-version
      SCRIPTMETA-DIST-BEGIN
      Script-ID=example.guides
      Version=1.2.3
      SCRIPTMETA-DIST-END
      x-release-please-end
      "
    `);
  });
});

describe("package metadata validation", () => {
  it.each([
    { input: { ...pkg, description: "bad */ code" }, field: /description/ },
    { input: { ...pkg, version: "1.0.0\nScript-ID=other" }, field: /version/ },
    { input: { ...pkg, author: {} }, field: /author\.name/ },
    { input: { ...pkg, scriptmeta: { ...pkg.scriptmeta, name: "  " } }, field: /scriptmeta\.name/ },
    { input: { ...pkg, description: "Description-END" }, field: /description/ },
    { input: { ...pkg, version: 123 }, field: /version/ },
  ])("rejects invalid $field", ({ input, field }) => {
    expect(() => scriptMetaBanner(input)).toThrow(field);
    expect(() => scriptMetaDist(input)).toThrow(field);
  });
});
