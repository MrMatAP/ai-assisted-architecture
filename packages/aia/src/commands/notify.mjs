// aia notify --label <name> [--project <dir>] [--except <login,...>]
// The comment aia-notify posts when a taxonomy label is added to an aia:on-issue issue (ADR-11): the approvers and
// experts the label newly concerns, worked out from aia.json and the model. Prints nothing when nobody is new.
import { takeProject } from '../project.mjs'
import { derivedLabels } from '../structure.mjs'
import { loadInstance } from '../verify/checks.mjs'
import { approversOf, loginTest, rosterPeople } from '../verify/github-checks.mjs'

export const MARKER = '<!-- aia-notify -->'
export const usage = `aia notify --label <name> [--project <dir>] [--except <login,...>]

  Print the comment that mentions the people a taxonomy label concerns, or nothing when nobody is new.`

/** The people a label concerns. */
export function concerned(instance, label) {
    const roles = instance.config?.roles ?? {}
    if (label.startsWith('discipline::')) return rosterPeople(roles.disciplines?.[label.slice(12)])
    if (!/^(component|flow|external|actor)::/.test(label)) return []
    const el = derivedLabels(instance.doc, instance.classification).find((l) => l.name === label)
    // A proposed label names no element yet; its approver is the lead architect.
    return el ? approversOf(instance, el.id) : roles.lead_architect ? [roles.lead_architect] : []
}

export function notifyComment(instance, label, except = []) {
    const skip = new Set(except.map((e) => e.replace(/^@/, '').toLowerCase()))
    const people = [...new Set(concerned(instance, label))].filter((p) => !skip.has(p.toLowerCase())).sort()
    if (!people.length) return null
    const isPersonLogin = loginTest(instance.config)
    const logins = people.filter(isPersonLogin).map((p) => `@${p}`)
    const names = people.filter((p) => !isPersonLogin(p))
    const lines = [MARKER, `This issue now carries \`${label}\`.`]
    if (logins.length) lines.push(`${logins.join(', ')}: your input is needed on this question.`)
    if (names.length) lines.push(`Without a GitHub login: ${names.join(', ')}. The claimant arranges a facilitator.`)
    return lines.join('\n\n') + '\n'
}

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    let label = null
    let except = []
    for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--label') label = rest[++i]
        else if (rest[i] === '--except') except = (rest[++i] ?? '').split(',').map((s) => s.trim()).filter(Boolean)
        else {
            console.error(`aia notify: unknown argument '${rest[i]}'\n\n${usage}`)
            return 2
        }
    }
    if (!label) {
        console.error(usage)
        return 2
    }
    const body = notifyComment(loadInstance(project, { validateWithCalm: false }), label, except)
    if (body) process.stdout.write(body)
    return 0
}
