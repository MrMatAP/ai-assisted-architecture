// aia unclaim <issue> [--reason <text>] [--project <dir>] [--repo owner/name] [--dry-run]
// Release a claim: unassign the issue and say so in a comment (ADR-73). Refuses a closed issue, an issue with an open
// closing pull request, and a caller who is neither the assignee nor the lead architect.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { takeProject } from '../project.mjs'
import { defaultRepo, git } from '../git.mjs'
import { github } from '../platform/github.mjs'
import { checkUnclaim, releaseComment, unpushedBranches } from '../unclaim.mjs'

export const usage = `aia unclaim <issue> [--reason <text>] [--project <dir>] [--repo owner/name] [--dry-run]

  Unassign an issue and post one comment saying who released it. Refuses a closed issue, an issue that an open pull
  request closes, and anyone but the assignee or the lead architect. Never deletes a local branch.`


export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    let number = null
    let reason = ''
    let repo = process.env.GITHUB_REPOSITORY ?? null
    let dry = false
    for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--reason') reason = rest[++i] ?? ''
        else if (rest[i] === '--repo') repo = rest[++i]
        else if (rest[i] === '--dry-run') dry = true
        else if (/^#?\d+$/.test(rest[i]) && number === null) number = Number(rest[i].replace('#', ''))
        else {
            console.error(`aia unclaim: unknown argument '${rest[i]}'\n\n${usage}`)
            return 2
        }
    }
    if (number === null) {
        console.error(`aia unclaim: name the issue\n\n${usage}`)
        return 2
    }
    repo ??= defaultRepo(project)
    if (!repo) {
        console.error(`aia unclaim: no repository (pass --repo, or add an origin remote)\n\n${usage}`)
        return 2
    }
    const platform = github(repo)
    const lead = JSON.parse(readFileSync(join(project, 'aia.json'), 'utf8')).roles?.lead_architect ?? null
    const caller = platform.currentUser()
    const { number: n, state, assignees } = platform.getIssue(number)
    const issue = { number: n, state, assignees }
    const openPullRequests = platform.openChangeRequests()
    const { ok, refusals } = checkUnclaim({ issue, caller, lead, openPullRequests })
    if (!ok) {
        for (const r of refusals) console.error(`aia unclaim: ${r}`)
        return 1
    }
    const branches = (git(project, ['for-each-ref', '--format=%(refname:short)', 'refs/heads/aia/'], { allowFail: true }) ?? '')
        .split('\n')
        .filter(Boolean)
        .map((name) => ({ name, ahead: Number((git(project, ['rev-list', '--count', `origin/${name}..${name}`], { allowFail: true }) ?? git(project, ['rev-list', '--count', `${name}`, '--not', '--remotes'], { allowFail: true }) ?? '0').trim()) }))
    for (const b of unpushedBranches(branches, number)) console.error(`warning: the local branch ${b} has unpushed commits; it is not deleted`)
    if (dry) {
        console.log(`would unassign ${issue.assignees.map((a) => `@${a}`).join(', ')} from #${number} and comment:\n`)
        console.log(releaseComment({ caller, assignees: issue.assignees, reason }))
        return 0
    }
    if (issue.assignees.length) platform.removeAssignees(number, issue.assignees)
    platform.comment(number, releaseComment({ caller, assignees: issue.assignees, reason }))
    console.log(`released #${number}`)
    return 0
}
