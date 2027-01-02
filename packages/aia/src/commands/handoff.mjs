// aia handoff --id <element> --engineering <login> [--ops-team …] [--ops-head …] [--hotline …] [--date …] [--project <dir>]
// Record an element's owners and handed_off in its spec source (ADR-12), for /aia:handoff.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { takeProject } from '../project.mjs'
import { setHandoff } from '../handoff.mjs'

export const usage = `aia handoff --id <element> --engineering <login> [--ops-team <team>] [--ops-head <name>] [--hotline <number>]
            [--date YYYY-MM-DD] [--project <dir>]

  Write owners and handed_off into the element's spec source; runtime fields left out keep their value.`

export async function run(args) {
    if (args.includes('--help') || !args.length) {
        console.log(usage)
        return args.length ? 0 : 2
    }
    const { project, rest } = takeProject(args)
    const o = {}
    for (let i = 0; i < rest.length; i += 2) o[rest[i].replace(/^--/, '')] = rest[i + 1]
    if (!o.id || !o.engineering) {
        console.error(usage)
        return 2
    }
    const file = ['components', 'flows'].map((k) => `drafted/specs/${k}/${o.id}.md`).find((f) => existsSync(join(project, f)))
    if (!file) {
        console.error(`aia handoff: '${o.id}' has no spec source`)
        return 1
    }
    const runtime = { ops_team: o['ops-team'], ops_head: o['ops-head'], hotline: o.hotline }
    writeFileSync(join(project, file), setHandoff(readFileSync(join(project, file), 'utf8'), { date: o.date ?? new Date().toISOString().slice(0, 10), engineering: o.engineering, runtime }))
    console.log(file)
    return 0
}
