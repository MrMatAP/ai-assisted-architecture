// aia resolution <comment.md>
// Parse a resolution comment (ADR-11) into JSON for /aia:start; exits 1 when it is not one or is incomplete.
import { readFileSync } from 'node:fs'
import { parseResolution } from '../resolution.mjs'

export const usage = `aia resolution <comment.md>

  Print the resolution comment's sections as JSON. Exits 1 when the text is not a resolution comment or lacks a section.`

export async function run(args) {
    if (!args.length || args.includes('--help')) {
        console.log(usage)
        return args.length ? 0 : 2
    }
    const r = parseResolution(readFileSync(args[0], 'utf8'))
    if (!r) {
        console.error('aia resolution: not a resolution comment (no "## Resolution" heading)')
        return 1
    }
    console.log(JSON.stringify(r, null, 2))
    return r.problems.length ? 1 : 0
}
