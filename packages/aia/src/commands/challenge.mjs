// aia challenge <spec issue>... --title <text> (--why <text> | --body-file <file>) [--repo owner/name] [--project <dir>]
// Open a challenge of engineering spec issues from the terminal, as the challenge issue form does (ADR-76, #121).
import { readFileSync } from 'node:fs'
import { challengeIssue } from '../challenged.mjs'
import { defaultRepo } from '../git.mjs'
import { takeProject } from '../project.mjs'
import { ghClient } from '../sync/github.mjs'

export const usage = `aia challenge <spec issue>... --title <text> (--why <text> | --body-file <file>) [--repo owner/name] [--project <dir>]

  Open a challenge of one or more engineering spec issues, as the challenge issue form does: its headings, one
  "Challenges: #n" line per spec issue, and the labels aia:challenge and needs-triage. Refuses an issue that is not an
  open eng-spec issue. Prints the new issue's link.`

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    const specs = []
    let title = null
    let why = null
    let repo = null
    for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--title') title = rest[++i]
        else if (rest[i] === '--why') why = rest[++i]
        else if (rest[i] === '--body-file') why = readFileSync(rest[++i], 'utf8')
        else if (rest[i] === '--repo') repo = rest[++i]
        else if (/^#?\d+$/.test(rest[i])) specs.push(Number(rest[i].replace('#', '')))
        else {
            console.error(`aia challenge: unknown argument '${rest[i]}'\n\n${usage}`)
            return 2
        }
    }
    repo = repo ?? defaultRepo(project)
    if (!specs.length || !repo) {
        console.error(`aia challenge: ${specs.length ? 'no repository (pass --repo or add a GitHub origin remote)' : 'name the spec issue'}\n\n${usage}`)
        return 2
    }
    const gh = ghClient(repo)
    const { issue, refusals } = challengeIssue(gh, { specs, title, why })
    if (!issue) {
        for (const r of refusals) console.error(`aia challenge: ${r}`)
        return 1
    }
    const created = gh.createIssue(issue)
    console.log(`https://github.com/${repo}/issues/${created.number}`)
    return 0
}
