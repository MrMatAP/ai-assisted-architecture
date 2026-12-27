// The files that carry the methodology's release version. They hold a placeholder on main; the release build
// stamps the computed version into all of them (ADR-23), so tag, npm package and plugin always agree.
import { readFileSync, writeFileSync } from 'node:fs'

export const VERSIONED = [
    new URL('../packages/aia/package.json', import.meta.url),
    new URL('../plugins/aia/.claude-plugin/plugin.json', import.meta.url)
]

export function read(file) {
    return JSON.parse(readFileSync(file, 'utf8')).version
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
