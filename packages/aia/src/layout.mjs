// The instance layout (ADR-106): src/ for what you write, drafted/ for what the skills draft from decisions and you may
// correct, generated/ for what only the build writes. This moves an instance laid out before ADR-106.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, renameSync, rmdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

/** Old path → new path, in the order the moves are made. */
export const MOVES = [
    ['docs/architecture/arc42', 'generated/architecture'],
    ['docs/architecture', 'generated'],
    ['docs/model', 'drafted/model'],
    ['docs/specs', 'drafted/specs'],
    ['docs/views', 'drafted/views'],
    ['docs/adr', 'drafted/adr'],
    ['docs/arc42', 'src/architecture'],
    ['docs/brand', 'src/brand'],
    ['docs/deferrals.yml', 'src/deferrals.yml'],
    ['docs/agents', '.aia/agents']
]

/** Whether an instance still uses the layout before ADR-106. */
export function oldLayout(root) {
    return MOVES.some(([from]) => existsSync(join(root, from))) && !existsSync(join(root, 'drafted'))
}

/** Where a path of the old layout lives now, or null when it is not one. */
export function movedPath(path) {
    for (const [from, to] of MOVES) if (path === from || path.startsWith(`${from}/`)) return to + path.slice(from.length)
    return null
}

/**
 * Move an instance to the ADR-106 layout, with git mv when the folder is a repository so history follows, and remove
 * a docs/ folder left empty. Returns the moves made, as [from, to].
 */
export function migrateLayout(root, { useGit = true } = {}) {
    if (!oldLayout(root)) return []
    const made = []
    // The whole output folder first, then the Arc42 folder inside it; MOVES lists the specific path first for movedPath.
    const order = [['docs/architecture', 'generated'], ['generated/arc42', 'generated/architecture'], ...MOVES.slice(2)]
    for (const [from, to] of order) {
        if (!existsSync(join(root, from)) || existsSync(join(root, to))) continue
        mkdirSync(dirname(join(root, to)), { recursive: true })
        const r = useGit ? spawnSync('git', ['mv', from, to], { cwd: root, encoding: 'utf8' }) : { status: 1 }
        if (r.status !== 0) renameSync(join(root, from), join(root, to))
        made.push([from, to])
    }
    const docs = join(root, 'docs')
    if (existsSync(docs) && readdirSync(docs).length === 0) rmdirSync(docs)
    return made
}
