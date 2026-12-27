// Where an instance keeps its sources and outputs (ADR-5, ADR-8).
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const SCHEMA = 'https://calm.finos.org/release/1.4/meta/calm.json'

export function paths(root) {
    const r = resolve(root)
    return {
        root: r,
        config: join(r, 'aia.json'),
        model: join(r, 'docs', 'model'),
        header: join(r, 'docs', 'model', 'architecture.json'),
        nodes: join(r, 'docs', 'model', 'nodes'),
        relationships: join(r, 'docs', 'model', 'relationships'),
        flows: join(r, 'docs', 'model', 'flows'),
        adr: join(r, 'docs', 'adr'),
        outputs: join(r, 'docs', 'architecture'),
        assembled: join(r, 'docs', 'architecture', 'calm', 'architecture.json'),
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
