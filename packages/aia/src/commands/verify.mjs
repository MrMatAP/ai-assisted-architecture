// aia verify [--project <dir>] [--base <ref>] [--branch <name>] [--readiness <id,...>] [--out <dir>] [--format text|json|markdown] [--no-validate]
//            [--github [--repo owner/name] [--pr <n>] | --github-data <file>] [--not-last]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { paths, takeProject } from '../project.mjs'
import { verify } from '../verify/engine.mjs'
import { loadInstance } from '../verify/checks.mjs'
import { fetchGitHubData } from '../verify/github-data.mjs'
import { githubLine, markdown } from '../verify/report.mjs'
import { toolingVersion } from '../cli.mjs'
import { defaultRepo } from '../git.mjs'

export const usage = `aia verify [--project <dir>] [--base <ref>] [--branch <name>] [--readiness <id,...>]
           [--out <dir>] [--format text|json|markdown] [--no-validate]
           [--github [--repo owner/name] [--pr <n>] | --github-data <file>] [--not-last]

  Check the instance for consistency (ADR-7). Writes verify.json and verify.md
  to build/ (or --out) and exits 1 when there are errors.

  --base <ref>         compare with <ref>, usually origin/main: findings also on
                       it are warnings, and change-based checks run
  --branch <name>      the branch being verified (default: the current branch)
  --readiness <ids>    also check hand-off readiness for these elements (ADR-12); "auto" with --base:
                       the elements whose spec source gains handed_off in this change
  --format <f>         what to print: text (default), json or markdown
  --no-validate        skip the CALM CLI
  --github             also run the checks that need GitHub data (logins, approvals, proposed labels, story
                       issues, readiness criteria 3 and 6); skipped with a notice without a token
  --repo <owner/name>  the repository (default: GITHUB_REPOSITORY, else the origin remote)
  --pr <n>             the pull request whose approvals count
  --github-data <file> use recorded GitHub data instead of fetching it
  --not-last           a part of a split issue other than the last: without --pr, it closes no ticket

  The deterministic checks only. AI advice is added by /aia:verify, or in CI
  when verify.ai_advice_in_ci is on.`

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    const opts = { readiness: [], validateWithCalm: true }
    let out = paths(project).build
    let format = 'text'
    let github = false
    let githubData = null
    let repo = null
    let pr = null
    for (let i = 0; i < rest.length; i++) {
        const a = rest[i]
        if (a === '--base') opts.base = rest[++i]
        else if (a === '--branch') opts.branch = rest[++i]
        else if (a === '--readiness') {
            const v = rest[++i]
            opts.readiness = v === 'auto' ? 'auto' : v.split(',').map((s) => s.trim()).filter(Boolean)
        }
        else if (a === '--out') out = rest[++i]
        else if (a === '--format') format = rest[++i]
        else if (a === '--no-validate') opts.validateWithCalm = false
        else if (a === '--not-last') opts.notLast = true
        else if (a === '--github') github = true
        else if (a === '--github-data') githubData = rest[++i]
        else if (a === '--repo') repo = rest[++i]
        else if (a === '--pr') pr = rest[++i]
        else {
            console.error(`aia verify: unknown option '${a}'\n\n${usage}`)
            return 2
        }
    }
    if (githubData) opts.github = { data: JSON.parse(readFileSync(githubData, 'utf8')), notice: null, repo: repo ?? null, pr }
    else if (github) {
        const instance = loadInstance(project, { validateWithCalm: false })
        // For "auto", fetch the open issues of every handed-off element; the checks only use those handed off now.
        const ids = opts.readiness === 'auto' ? ['components', 'flows'].flatMap((k) => [...instance.specs[k]].filter(([, s]) => s.data.handed_off).map(([id]) => id)) : opts.readiness
        const r = repo ?? defaultRepo(project)
        opts.github = { ...fetchGitHubData(instance, { repo: r, pr, readiness: ids }), repo: r, pr }
    }
    const result = { tooling: toolingVersion(), ...verify(project, opts) }
    for (const n of result.notices ?? []) console.error(`notice: ${n}`)
    mkdirSync(out, { recursive: true })
    writeFileSync(join(out, 'verify.json'), JSON.stringify(result, null, 2) + '\n')
    const md = markdown(result)
    writeFileSync(join(out, 'verify.md'), md)
    if (format === 'json') console.log(JSON.stringify(result, null, 2))
    else if (format === 'markdown') process.stdout.write(md)
    else {
        for (const f of result.findings) console.log(`${f.severity}: ${f.code} ${f.message}${f.file ? ` [${f.file}]` : ''}${f.onBase ? ' (already on main)' : ''}${f.deferred ? ` (deferred to #${f.deferred.issue})` : ''}`)
        for (const i of result.info ?? []) console.log(`info: ${i}`)
        const s = result.summary
        console.log(`${s.errors} error(s), ${s.warnings} warning(s)`)
        const gh = githubLine(result.github)
        if (gh) console.log(gh.replace(/`/g, ''))
    }
    return result.summary.errors ? 1 : 0
}
