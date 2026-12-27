// aia version-bump <major|minor> [--project <dir>]
// Change version in aia.json to the next major.minor (ADR-23); refuses one lower than the latest release.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { takeProject } from '../project.mjs'
import { latestReleaseTag } from '../git.mjs'
import { bumpVersion } from '../handoff.mjs'

export async function run(args) {
    const { project, rest } = takeProject(args)
    const part = rest[0]
    const file = join(project, 'aia.json')
    const config = JSON.parse(readFileSync(file, 'utf8'))
    let next
    try {
        next = bumpVersion(config.version, part)
    } catch (e) {
        console.error(`aia version-bump: ${e.message}`)
        return 2
    }
    const tag = latestReleaseTag(project)
    const m = tag && /^v?(\d+)\.(\d+)\./.exec(tag)
    if (m) {
        const [nM, nm] = next.split('.').map(Number)
        if (nM < Number(m[1]) || (nM === Number(m[1]) && nm < Number(m[2]))) {
            console.error(`aia version-bump: ${next} is lower than the latest release ${tag}`)
            return 1
        }
    }
    writeFileSync(file, JSON.stringify({ ...config, version: next }, null, 2) + '\n')
    console.log(next)
    return 0
}
