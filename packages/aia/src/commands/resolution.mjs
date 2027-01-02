// aia resolution <comment.md>
// Parse a resolution comment (ADR-11) into JSON for /aia:start; exits 1 when it is not one or is incomplete.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { takeProject } from '../project.mjs'
import { parseResolution } from '../resolution.mjs'
import { loadInstance } from '../verify/checks.mjs'

export const usage = `aia resolution <comment.md>

  Print the resolution comment's sections as JSON. Exits 1 when the text is not a resolution comment or lacks a section.
  In an instance (--project, default the current folder), an id under "introduces" that the model already has is a
  problem too: it belongs under "changes" (#148).`

export async function run(args) {
    if (!args.length || args.includes('--help')) {
        console.log(usage)
        return args.length ? 0 : 2
    }
    const { project, rest } = takeProject(args)
    const r = parseResolution(readFileSync(rest[0], 'utf8'))
    if (r && existsSync(join(project, 'aia.json'))) r.problems.push(...introducedAlready(r, loadInstance(project, { validateWithCalm: false }).doc))
    if (!r) {
        console.error('aia resolution: not a resolution comment (no "## Resolution" heading)')
        return 1
    }
    console.log(JSON.stringify(r, null, 2))
    return r.problems.length ? 1 : 0
}

/** Ids under "introduces" that the model already holds (#148). */
export function introducedAlready(r, doc) {
    const ids = new Set(['nodes', 'relationships', 'flows'].flatMap((k) => (doc[k] ?? []).map((e) => e['unique-id'])))
    return r.elements.introduces.filter((id) => ids.has(id)).map((id) => `'${id}' is already in the model: list it under "changes", not "introduces"`)
}
