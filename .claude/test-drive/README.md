# Test drive

Autonomous personas take an instance of the methodology through its whole workflow, on the public repository
`MrMatAP/ai-assisted-architecture-example` (#42). The repository keeps its history: each later test drive upgrades it
to the new release and plays another round of [the scenario](scenario.md), so it grows into the example the user guide
points to. Nothing here is shipped (ADR-61).

## Personas and identities

| Persona | Role                      | GitHub identity                 | Definition                                          |
|---------|---------------------------|---------------------------------|-----------------------------------------------------|
| Ada     | lead architect            | the maintainer's account        | [test-drive-ada](../agents/test-drive-ada.md)       |
| Priya   | privacy expert            | the maintainer's account        | [test-drive-priya](../agents/test-drive-priya.md)   |
| Erin    | engineer                  | the maintainer's account        | [test-drive-erin](../agents/test-drive-erin.md)     |
| Ravi    | participant               | the machine account             | [test-drive-ravi](../agents/test-drive-ravi.md)     |
| Felix   | participant, facilitator  | the machine account             | [test-drive-felix](../agents/test-drive-felix.md)   |

Olu, the operations expert, has no GitHub account; Felix relays for him. Personas on one account sign every comment, so
the history reads as five people. Two logins cannot show two experts disagreeing, or an expert approving apart from
the engineer; those stay untested until a third login exists.

## One turn

```sh
.claude/test-drive/turn.sh <persona> <release tag> "<goal for this turn>"
```

`turn.sh` runs one headless agent session as the persona, in the persona's own clone under `~/aia-test-drive/`, as
if on their own machine:

- the GitHub identity comes from `~/.config/aia-test-drive/gh-owner` or `gh-machine` (`GH_CONFIG_DIR`), and git
  pushes through it; commits use the account's no-reply address;
- the model is the persona's `model:` (all `sonnet`: participants will not all run the strongest model); set
  `AIA_TEST_DRIVE_MODEL=opus` for one turn to tell a model's slip from a methodology break; the log's first line
  records model and release;
- the plugin is loaded from a clone of the methodology at the release tag (`--plugin-dir`), so nothing is installed
  into the maintainer's own agent configuration;
- only project and local settings load, plus [`persona-settings.json`](persona-settings.json), which allowlists the
  tools and denies reading the methodology and private repositories, force-pushes and destructive `gh` commands;
- the transcript goes to `~/aia-test-drive/logs/`.

The orchestrator (an agent session in this repository) runs the turns in the order of the scenario, checks each
phase's expectations on GitHub, logs each phase on #42 and stops at the first break of the methodology. A break is
filed in this repository with the label `test-drive`, fixed, released, and the drive resumes on the new release.

## Setup, once, by the maintainer

1. A machine account, with two-factor authentication, invited to the example repository with **Write**.
2. The maintainer's identity, restricted to the example repository: a fine-grained token (owner: the maintainer,
   repository: `ai-assisted-architecture-example` only; Contents, Issues, Pull requests and Workflows read and write;
   Actions, Commit statuses and Metadata read), then
   `GH_CONFIG_DIR=~/.config/aia-test-drive/gh-owner gh auth login --with-token --insecure-storage < token-file`.
   `--insecure-storage` is essential: `gh` keys the system keychain by host and account, not by `GH_CONFIG_DIR`, so
   without it this login replaces the maintainer's own `gh` login (and a later re-login would hand the personas the
   maintainer's full token). Check with `gh auth status` under both configurations: the test-drive one must name its
   `hosts.yml`, and must get 404 for any repository other than the example.
3. The machine identity:
   `GH_CONFIG_DIR=~/.config/aia-test-drive/gh-machine gh auth login --hostname github.com --git-protocol https --web --scopes workflow`.
4. After bootstrap, the repository settings that `aia bootstrap checklist` prints; personas never change settings.
