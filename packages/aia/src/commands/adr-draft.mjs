// aia adr-draft --issue <n> --title <title> --resolution <comment.md> --author <login> --claimed-by <login>
//               [--part <n>] [--context <text>] [--supersedes ADR-a,ADR-b] [--date YYYY-MM-DD] [--project <dir>]
// Write the ADR drafted from a resolution comment (ADR-4, ADR-11) for /aia:start; refuses to overwrite one.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { takeProject } from '../project.mjs'
import { draftAdr } from '../adr.mjs'
import { parseResolution } from '../resolution.mjs'

export const usage = `aia adr-draft --issue <n> --title <title> --resolution <comment.md> --author <login> --claimed-by <login>
              [--part <n>] [--context <text>] [--supersedes <ids>] [--date YYYY-MM-DD] [--project <dir>]

  Write drafted/adr/<issue>-<slug>.md from the resolution comment and print its path. Never overwrites.`

export async function run(args) {
    if (args.includes('--help') || !args.length) {
        console.log(usage)
        return args.length ? 0 : 2
    }
    const { project, rest } = takeProject(args)
    const o = {}
    for (let i = 0; i < rest.length; i += 2) o[rest[i].replace(/^--/, '')] = rest[i + 1]
    for (const k of ['issue', 'title', 'resolution', 'author', 'claimed-by']) {
        if (!o[k]) {
            console.error(`aia adr-draft: --${k} is required\n\n${usage}`)
            return 2
        }
    }
    const resolution = parseResolution(readFileSync(o.resolution, 'utf8'))
    if (!resolution || resolution.problems.length) {
        console.error(`aia adr-draft: the resolution comment is incomplete: ${resolution ? resolution.problems.join('; ') : 'no "## Resolution" heading'}`)
        return 1
    }
    const d = draftAdr({
        issue: Number(o.issue),
        part: o.part ? Number(o.part) : null,
        title: o.title,
        date: o.date ?? new Date().toISOString().slice(0, 10),
        author: o.author,
        claimedBy: o['claimed-by'],
        context: o.context,
        supersedes: o.supersedes ? o.supersedes.split(',').map((s) => s.trim()) : [],
        resolution
    })
    const file = join(project, d.file)
    if (existsSync(file)) {
        console.error(`aia adr-draft: ${d.file} exists; edit it instead`)
        return 1
    }
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, d.text)
    console.log(d.file)
    return 0
}
