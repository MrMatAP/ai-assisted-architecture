// aia challenged --repo <owner/name> --body-file <file> [--body-file <file>]
// Keeps aia:challenged current on the engineering spec issues a challenge names (ADR-98); run by aia-notify.
import { readFileSync } from 'node:fs'
import { updateChallenged } from '../challenged.mjs'
import { github } from '../platform/github.mjs'

export const usage = `aia challenged --repo <owner/name> --body-file <file> [--body-file <file>]

  Add or remove aia:challenged on the engineering spec issues named in the Challenges: lines of the given
  challenge bodies (now, and before an edit), so the label follows the open challenges (ADR-98).`

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    let repo = process.env.GITHUB_REPOSITORY ?? null
    const files = []
    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--repo') repo = args[++i]
        else if (args[i] === '--body-file') files.push(args[++i])
        else {
            console.error(`aia challenged: unknown argument '${args[i]}'\n\n${usage}`)
            return 2
        }
    }
    if (!repo || !files.length) {
        console.error(usage)
        return 2
    }
    const log = updateChallenged(github(repo), files.map((f) => readFileSync(f, 'utf8')))
    for (const l of log) console.log(l)
    if (!log.length) console.log('aia challenged: nothing to change')
    return 0
}
