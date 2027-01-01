// aia pr-body [--branch <name>] [--base <ref>] [--verify build/verify.json] [--not-last] [--description <text>]
//             [--users <users.json>] [--format json|text] [--project <dir>]
// The pull request's title and body for an aia/* branch (ADR-14), so that its squash commit reads as the ADR shows.
import { readFileSync } from 'node:fs'
import { takeProject } from '../project.mjs'
import { currentBranch } from '../git.mjs'
import { pullRequestText } from '../adr.mjs'

export const usage = `aia pr-body [--branch <name>] [--base origin/main] [--verify build/verify.json] [--not-last]
            [--description <text>] [--users <users.json>] [--objections <objections.json>]
            [--format json|text] [--project <dir>]

  Print the title and body of the branch's pull request. --users maps logins to { id, name } for the
  Co-authored-by trailers; --not-last writes "Refs #n" for one part of a split issue; --objections takes the output of
  aia objections --format json and lists the unsettled ones (ADR-119).`

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    const o = { base: 'origin/main', last: true, format: 'json' }
    for (let i = 0; i < rest.length; i++) {
        const a = rest[i]
        if (a === '--not-last') o.last = false
        else if (a === '--branch') o.branch = rest[++i]
        else if (a === '--base') o.base = rest[++i]
        else if (a === '--verify') o.verify = JSON.parse(readFileSync(rest[++i], 'utf8'))
        else if (a === '--description') o.description = rest[++i]
        else if (a === '--users') o.users = JSON.parse(readFileSync(rest[++i], 'utf8'))
        else if (a === '--objections') o.objections = JSON.parse(readFileSync(rest[++i], 'utf8'))
        else if (a === '--format') o.format = rest[++i]
        else {
            console.error(`aia pr-body: unknown argument '${a}'\n\n${usage}`)
            return 2
        }
    }
    o.branch ??= currentBranch(project)
    try {
        const t = pullRequestText(project, o)
        if (o.format === 'text') process.stdout.write(`${t.title}\n\n${t.body}`)
        else console.log(JSON.stringify(t, null, 2))
        return 0
    } catch (e) {
        console.error(`aia pr-body: ${e.message}`)
        return 1
    }
}
