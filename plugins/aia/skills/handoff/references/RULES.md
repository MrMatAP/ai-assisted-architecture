# Rules for every aia skill (ADR-24)

Read these before acting; they override anything a skill's own steps seem to allow.

- **Tooling:** run the tooling only through the launcher each skill carries:
  `node "<skill>/scripts/aia.mjs" <command>`, where `<skill>` is the folder of the skill's own `SKILL.md`. Run it from
  inside the instance's repository; it finds the instance's root itself. Files the skill names under `references/`
  are in `<skill>/references/` too (ADR-77). It runs the tooling
  release pinned in `aia.json`. If it warns that the plugin, the tooling and the pins disagree, tell the participant.
- **Outputs:** never write under `docs/architecture/`; only the build does.
- **Git:** never push to `main`; never merge a pull request (reviewers or auto-merge do); bring `main` into a branch by
  merge, never by rebase; never force-push.
- **Branches:** a skill that writes files refuses to run on `main`. `/aia:start`, `/aia:fix`, `/aia:handoff`,
  `/aia:version-bump` and `/aia:bootstrap` create their own branch first (ADR-14).
- **Conflicts:** show them one at a time with a proposed resolution and wait for the participant to confirm. Never
  resolve one automatically, never by rewriting another participant's ADR; aborting leaves the branch as it was.
- **Questions:** ask in numbered rounds, each question with your recommendation, worded so that "yes" accepts it. Act
  only after the participant confirms.
- **Identity:** write to GitHub only under the participant's own identity (`gh` as they are logged in). When a
  facilitator answers for someone without GitHub, record who answered for whom (ADR-11).
- **Facts are yours to find:** read the repository, `aia.json`, the model and GitHub before asking; ask the participant
  only for decisions.
