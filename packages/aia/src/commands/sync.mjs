// aia sync [--project <dir>] [--repo owner/name] [--sha <commit>] [--outputs <dir>] [--dry-run]
// The side effects on GitHub after outputs have merged (ADR-8): labels, ADR issue labels, eng-spec issues.
import { takeProject } from '../project.mjs'
import { defaultRepo, git } from '../git.mjs'
import { loadInstance } from '../verify/checks.mjs'
import { loadBrand } from '../render/brand.mjs'
import { ghClient } from '../sync/github.mjs'
import { sync } from '../sync/sync.mjs'

export const usage = `aia sync [--project <dir>] [--repo owner/name] [--sha <commit>] [--outputs <dir>] [--dry-run]

  Bring GitHub in line with the merged outputs: labels from the model, element labels on ADR issues, and eng-spec
  issues for handed-off elements. --repo defaults to GITHUB_REPOSITORY, else the origin remote, --sha to GITHUB_SHA or HEAD. --dry-run
  reads GitHub and prints what would change, without changing it.`

/** Wrap a client so that writes are recorded instead of made. */
function dryRun(gh) {
    let next = 1e9
    const noop = () => null
    return { ...gh, createLabel: noop, updateLabel: noop, addLabels: noop, updateIssue: noop, comment: noop, createIssue: (i) => ({ ...i, number: next++, state: 'open' }) }
}

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    let repo = null
    let sha = process.env.GITHUB_SHA ?? null
    let outputs = 'docs/architecture'
    let dry = false
    for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--repo') repo = rest[++i]
        else if (rest[i] === '--sha') sha = rest[++i]
        else if (rest[i] === '--outputs') outputs = rest[++i]
        else if (rest[i] === '--dry-run') dry = true
        else {
            console.error(`aia sync: unknown argument '${rest[i]}'\n\n${usage}`)
            return 2
        }
    }
    repo ??= defaultRepo(project)
    if (!repo) {
        console.error('aia sync: no repository; pass --repo owner/name, set GITHUB_REPOSITORY or add a GitHub origin remote')
        return 2
    }
    sha ??= git(project, ['rev-parse', 'HEAD']).trim()
    const instance = loadInstance(project, { validateWithCalm: false })
    const errors = instance.assembled.problems.filter((p) => p.severity === 'error')
    if (errors.length) {
        for (const e of errors) console.error(`error: ${e.file ? `${e.file}: ` : ''}${e.message}`)
        return 1
    }
    const gh = dry ? dryRun(ghClient(repo)) : ghClient(repo)
    const log = sync(instance, loadBrand(project), gh, { repo, sha, outputs })
    for (const l of log) console.log(`${dry ? 'would: ' : ''}${l}`)
    console.log(`aia sync: ${log.length ? `${log.length} change${log.length === 1 ? '' : 's'}` : 'nothing to change'}${dry ? ' (dry run)' : ''}`)
    return 0
}
