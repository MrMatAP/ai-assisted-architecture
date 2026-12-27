// aia verify [--project <dir>] [--base <ref>] [--branch <name>] [--readiness <id,...>] [--out <dir>] [--format text|json|markdown] [--no-validate]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { paths, takeProject } from '../project.mjs'
import { verify } from '../verify/engine.mjs'
import { markdown } from '../verify/report.mjs'
import { toolingVersion } from '../cli.mjs'

export const usage = `aia verify [--project <dir>] [--base <ref>] [--branch <name>] [--readiness <id,...>]
           [--out <dir>] [--format text|json|markdown] [--no-validate]

  Check the instance for consistency (ADR-7). Writes verify.json and verify.md
  to build/ (or --out) and exits 1 when there are errors.

  --base <ref>         compare with <ref>, usually origin/main: findings also on
                       it are warnings, and change-based checks run
  --branch <name>      the branch being verified (default: the current branch)
  --readiness <ids>    also check hand-off readiness for these elements (ADR-12)
  --format <f>         what to print: text (default), json or markdown
  --no-validate        skip the CALM CLI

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
    for (let i = 0; i < rest.length; i++) {
        const a = rest[i]
        if (a === '--base') opts.base = rest[++i]
        else if (a === '--branch') opts.branch = rest[++i]
        else if (a === '--readiness') opts.readiness = rest[++i].split(',').map((s) => s.trim()).filter(Boolean)
        else if (a === '--out') out = rest[++i]
        else if (a === '--format') format = rest[++i]
        else if (a === '--no-validate') opts.validateWithCalm = false
        else {
            console.error(`aia verify: unknown option '${a}'\n\n${usage}`)
            return 2
        }
    }
    const result = { tooling: toolingVersion(), ...verify(project, opts) }
    mkdirSync(out, { recursive: true })
    writeFileSync(join(out, 'verify.json'), JSON.stringify(result, null, 2) + '\n')
    const md = markdown(result)
    writeFileSync(join(out, 'verify.md'), md)
    if (format === 'json') console.log(JSON.stringify(result, null, 2))
    else if (format === 'markdown') process.stdout.write(md)
    else {
        for (const f of result.findings) console.log(`${f.severity}: ${f.code} ${f.message}${f.file ? ` [${f.file}]` : ''}${f.onBase ? ' (already on main)' : ''}${f.deferred ? ` (deferred to #${f.deferred.issue})` : ''}`)
        const s = result.summary
        console.log(`${s.errors} error(s), ${s.warnings} warning(s)`)
    }
    return result.summary.errors ? 1 : 0
}
