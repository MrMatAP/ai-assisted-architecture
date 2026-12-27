// aia leak-check <draft.md> [--project <dir>] [--repo owner/name] [--format text|json]
// List every name of the instance that appears in a draft methodology issue (ADR-25). Exits 1 when there are
// matches; the participant rewrites the draft or approves each match.
import { readFileSync } from 'node:fs'
import { takeProject } from '../project.mjs'
import { loadInstance } from '../verify/checks.mjs'
import { leakCheck, leakTerms } from '../leak.mjs'

export const usage = `aia leak-check <draft.md> [--project <dir>] [--repo owner/name] [--format text|json]

  List every element id or name, label, roster name, ADR title or repository name of the instance that appears in
  the draft, with its source. Case and separators (-, _, spaces) are ignored. Exits 1 when anything matches.`

export async function run(args) {
    if (args.includes('--help') || !args.length) {
        console.log(usage)
        return args.length ? 0 : 2
    }
    const { project, rest } = takeProject(args)
    let repository = null
    let format = 'text'
    let draft = null
    for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--repo') repository = rest[++i]
        else if (rest[i] === '--format') format = rest[++i]
        else if (!draft) draft = rest[i]
        else {
            console.error(`aia leak-check: unexpected argument '${rest[i]}'`)
            return 2
        }
    }
    const instance = loadInstance(project, { validateWithCalm: false })
    const matches = leakCheck(readFileSync(draft, 'utf8'), leakTerms(instance, { repository }))
    if (format === 'json') console.log(JSON.stringify({ draft, matches }, null, 2))
    else if (!matches.length) console.log('aia leak-check: no names of the instance found')
    else {
        for (const m of matches) console.log(`line ${m.lines.join(', ') || '?'}: "${m.term}" (${m.source})`)
        console.log(`aia leak-check: ${matches.length} match${matches.length === 1 ? '' : 'es'}; rewrite the draft or approve each one`)
    }
    return matches.length ? 1 : 0
}
