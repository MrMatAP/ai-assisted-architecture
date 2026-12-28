// The files that carry the methodology's release version. They hold a placeholder on main; the release build
// stamps the computed version into all of them (ADR-23), so tag, npm package and plugin always agree.
import { readFileSync, writeFileSync } from 'node:fs'

export const VERSIONED = [
    new URL('../packages/aia/package.json', import.meta.url),
    new URL('../plugins/aia/.claude-plugin/plugin.json', import.meta.url),
    new URL('../plugins/aia/.codex-plugin/plugin.json', import.meta.url)
]

/** Text files that show the release between <!-- aia:version --> markers; the stamp rewrites what is between them. */
export const TEXTS = [new URL('../docs/user-guide/introduction.md', import.meta.url)]
const MARKED = /(<!-- aia:version -->)([^<]*)(<!-- \/aia:version -->)/

export function readText(file) {
    return readFileSync(file, 'utf8').match(MARKED)?.[2]
}

export function writeText(file, version) {
    const text = readFileSync(file, 'utf8')
    if (!MARKED.test(text)) throw new Error(`${file.pathname}: no <!-- aia:version --> marker`)
    writeFileSync(file, text.replace(MARKED, `$1${version}$3`))
}

export function read(file) {
    return JSON.parse(readFileSync(file, 'utf8')).version
}

export const SHRINKWRAP = new URL('../packages/aia/npm-shrinkwrap.json', import.meta.url)

/** The shrinkwrap names the package's own version twice; keep both in step with package.json. */
export function writeShrinkwrap(version) {
    const json = JSON.parse(readFileSync(SHRINKWRAP, 'utf8'))
    json.version = version
    json.packages[''].version = version
    writeFileSync(SHRINKWRAP, JSON.stringify(json, null, 2) + '\n')
}

export function write(file, version) {
    const json = JSON.parse(readFileSync(file, 'utf8'))
    json.version = version
    writeFileSync(file, JSON.stringify(json, null, 2) + '\n')
}

export function checkVersionArg(version) {
    if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(version ?? '')) {
        console.error(`expected a version such as 1.4.0 or 1.4.7-dev0, got '${version ?? ''}'`)
        process.exit(2)
    }
}
