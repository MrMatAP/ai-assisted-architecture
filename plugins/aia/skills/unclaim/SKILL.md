---
name: unclaim
description: Release a claim on a ticket of an AI-Assisted Architecture instance by unassigning it, with a comment saying who released it. Use for "unclaim", "release this ticket", "I will not finish this one" or when the lead architect takes a stale claim back.
---

# /aia:unclaim

Specified in `docs/skills/unclaim.md` of the methodology (ADR-73). Read `<skill>/references/RULES.md` first, where `<skill>` is the folder of this file. `aia`
means the launcher `node "<skill>/scripts/aia.mjs"`.

1. Ask which issue, and for an optional reason for the comment.
2. `aia unclaim <issue> --dry-run`. If it refuses, tell the participant why, in its words, and **stop**: a closed issue
   cannot be unclaimed, an open pull request that closes the issue must be closed first (offer to do it), and only the
   assignee or the lead architect may release a claim.
3. Show what it would do and ask the participant to confirm.
4. `aia unclaim <issue> --reason "<reason>"`. It unassigns the issue and posts one comment.
5. Report any warning about a local `aia/<issue>-*` branch with unpushed commits. Never delete a branch. Leave the
   labels and `build/grilling/<issue>.md` alone.
