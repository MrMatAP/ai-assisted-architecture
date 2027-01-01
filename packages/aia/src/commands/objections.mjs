// aia objections --issue <n> [--repo owner/name] [--project <dir>] [--format text|json] [--check]
// The objections to a ticket's latest resolution (ADR-119), for /aia:start and /aia:merge.
import { spawnSync } from 'node:child_process'
import { defaultRepo } from '../git.mjs'
import { takeProject } from '../project.mjs'
import { loadInstance } from '../verify/checks.mjs'
import { approvalMode } from '../verify/github-checks.mjs'
import { latestResolution, objectionLine, objections } from '../objections.mjs'

export const usage = `aia objections --issue <n> [--repo owner/name] [--project <dir>] [--format text|json] [--check]

  List the **Objection** replies to the ticket's latest resolution comment: unsettled (from a person concerned, with no
  Dissent entry), settled, and from others; and the people concerned who gave a thumbs-down without a reason.
  --check exits 1 when approvals are enforced and an objection is unsettled (ADR-119).`

function gh(args) {
    const r = spawnSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    if (r.status !== 0) throw new Error(`gh ${args.join(' ')}: ${(r.stderr || r.stdout).trim()}`)
    return JSON.parse(r.stdout || 'null')
}

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    const opt = (k, d = null) => (rest.includes(k) ? rest[rest.indexOf(k) + 1] : d)
    const issue = opt('--issue')?.replace('#', '')
    const repo = opt('--repo') ?? defaultRepo(project)
    if (!/^\d+$/.test(issue ?? '') || !repo) {
        console.error(usage)
        return 2
    }
    const instance = loadInstance(project, { validateWithCalm: false })
    const comments = gh(['api', `repos/${repo}/issues/${issue}/comments?per_page=100`, '--paginate', '--slurp']).flat()
    const labels = gh(['api', `repos/${repo}/issues/${issue}`]).labels.map((l) => l.name)
    const latest = latestResolution(comments)
    const reactions = latest ? gh(['api', `repos/${repo}/issues/comments/${latest.id}/reactions?per_page=100`, '--paginate', '--slurp']).flat() : []
    const result = { mode: approvalMode(instance.config).mode, issue: Number(issue), ...objections(instance, comments, reactions, labels) }
    if (opt('--format') === 'json') console.log(JSON.stringify(result, null, 2))
    else {
        if (!result.resolution) console.log(`#${issue} has no resolution comment`)
        for (const o of result.unsettled) console.log(`unsettled: ${objectionLine(o)}`)
        for (const o of result.settled) console.log(`settled (Dissent): ${objectionLine(o)}`)
        for (const o of result.others) console.log(`from someone not concerned: ${objectionLine(o)}`)
        for (const p of result.noReason) console.log(`@${p} gave a thumbs-down without a reason: ask for an **Objection** reply`)
        if (result.resolution && !result.unsettled.length && !result.settled.length && !result.others.length && !result.noReason.length) console.log('no objections')
    }
    return rest.includes('--check') && result.mode === 'enforced' && result.unsettled.length ? 1 : 0
}
