# AGENTS.md

<!--VITE PLUS START-->

## Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at <https://viteplus.dev/guide/>.

### Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Requirements

All UXP scripts must be met SCRIPTMETA protocol.

## References

### Adobe UXP API Reference

<https://developer.adobe.com/uxp/uxp-api/>

- JavaScript: <https://developer.adobe.com/uxp/uxp-api/reference-js/>
- CSS: <https://developer.adobe.com/uxp/uxp-api/reference-css/>
- HTML: <https://developer.adobe.com/uxp/uxp-api/reference-html/>
- Spectrum: <https://developer.adobe.com/uxp/uxp-api/reference-spectrum/>
  - Built-in Components, useful for building rich UI
- Photoshop: <https://developer.adobe.com/photoshop/uxp/2022/ps-reference/?aio_external>
- InDesign: <https://developer.adobe.com/indesign/uxp/dom/api/?aio_external>
- Premiere: <https://developer.adobe.com/premiere-pro/uxp/ppro-reference/?aio_external>
- MediaEncoder: <https://developer.adobe.com/media-encoder/uxp/media-encoder-api/?aio_external>
- AfterEffects: <https://developer.adobe.com/after-effects/uxp/after-effects-api/?aio_external>

### SCRIPTMETA Protocol

<https://github.com/Yamonov/SCRIPTMETAKit>

- Metadata Authoring Guide: <https://github.com/Yamonov/SCRIPTMETAKit/blob/main/docs/MetadataAuthoring.md>
- Custom Metadata Fields: <https://github.com/Yamonov/SCRIPTMETAKit/blob/main/docs/CustomMetadataFields.md>
