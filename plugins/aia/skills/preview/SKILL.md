---
name: preview
description: Render the complete documentation of an AI-Assisted Architecture instance locally into build/preview, stamped as a preview, to see a branch's effect before it merges. Use for "preview", "render the docs" or "show me the architecture".
---

# /aia:preview

Specified in `docs/skills/preview.md` of the methodology (ADR-8, ADR-13). Read `${CLAUDE_PLUGIN_ROOT}/RULES.md`
first. `aia` means the launcher `node "${CLAUDE_PLUGIN_ROOT}/scripts/aia.mjs" --project "${CLAUDE_PROJECT_DIR}"`.

1. `aia assemble --check`. If the model does not assemble, stop and report each error with its file.
2. `aia render --out build/preview`. The output is laid out like `docs/architecture/`, stamped
   `<major>.<minor>.dev0` and marked PREVIEW on every page and diagram. Report its warnings, such as narratives not
   yet written.
3. Give the link to `build/preview/index.md` and to the headline diagrams `build/preview/diagrams/context.png` and
   `overview.png`. It asks nothing. Never copy a preview into `docs/architecture/`: only the build writes there.
