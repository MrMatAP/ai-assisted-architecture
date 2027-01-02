// Where an instance keeps its sources and outputs (ADR-5, ADR-8).
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'

export const SCHEMA = 'https://calm.finos.org/release/1.4/meta/calm.json'

export function paths(root) {
    const r = resolve(root)
    return {
        root: r,
        config: join(r, 'aia.json'),
        model: join(r, 'drafted', 'model'),
        header: join(r, 'drafted', 'model', 'architecture.json'),
        nodes: join(r, 'drafted', 'model', 'nodes'),
        relationships: join(r, 'drafted', 'model', 'relationships'),
        flows: join(r, 'drafted', 'model', 'flows'),
        adr: join(r, 'drafted', 'adr'),
        outputs: join(r, 'generated'),
        assembled: join(r, 'generated', 'calm', 'architecture.json'),
        build: join(r, 'build')
    }
}

/** The instance config, or null when the directory is not an instance. */
export function readConfig(root) {
    const file = paths(root).config
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

/** Take --project <dir> (default: the current directory) off an argument list. */
export function takeProject(args) {
    const rest = []
    let project = process.cwd()
    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--project') project = args[++i]
        else if (args[i].startsWith('--project=')) project = args[i].slice(10)
        else rest.push(args[i])
    }
    if (!project) throw new Error('--project needs a directory')
    return { project: resolve(project), rest }
}

export const DEFAULT_BRAND = 'src/brand'

const safeConfig = (root) => {
    try {
        return readConfig(root)
    } catch {
        return null
    }
}

/** Why a configured brand folder is not usable, or null: it must be a relative path inside the repository. */
export function brandProblem(brand) {
    if (brand === undefined) return null
    if (typeof brand !== 'string' || !brand.trim()) return 'must be a path'
    if (isAbsolute(brand) || /^[a-z]:[\\/]/i.test(brand) || brand.split(/[\\/]/).includes('..')) return 'must be a relative path inside the repository'
    return null
}

/** The instance's brand folder, relative to its root: "brand" in aia.json, or src/brand (ADR-13, ADR-106). */
export function brandDir(root, config = safeConfig(root)) {
    const brand = config?.brand
    return brandProblem(brand) === null && brand !== undefined ? brand.replace(/^\.\//, '').replace(/\/+$/, '') : DEFAULT_BRAND
}
