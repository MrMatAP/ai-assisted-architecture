<!-- The title reads as the outcome, such as the ADR's title. This body becomes the squash commit on main. -->

## Summary

<!-- What changes and why. Name the issue: Closes #<n> or Refs #<n>. -->

## Evidence

<!-- The tests you ran and what else shows the change works. -->

## Merge Danger

**Door:** <!-- two-way, or one-way when instances cannot go back -->
**Blast Radius:** <!-- what it affects if it is wrong -->

## Checklist

- [ ] `npm test` passes
- [ ] Generated files are current (`npm run package-agents`, `npm run findings-doc`, `npm run example`, as
      [CONTRIBUTING.md](https://github.com/MrMatAP/ai-assisted-architecture/blob/main/CONTRIBUTING.md#build-and-test) lists)
- [ ] A change of behaviour has an ADR in `docs/adr/`, and a changed skill its specification in `docs/skills/`
- [ ] `/review-docs` ran, when the change touches an ADR, a skill specification, the glossary, the tooling or
      the guide
- [ ] No names, decisions or content from a private architecture
