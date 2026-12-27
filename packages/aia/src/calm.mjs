// Validate an assembled architecture with the pinned CALM CLI.
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)

function calmBin() {
    const pkgFile = require.resolve('@finos/calm-cli/package.json')
    const bin = require(pkgFile).bin
    return join(dirname(pkgFile), typeof bin === 'string' ? bin : bin.calm)
}

/**
 * Run `calm validate` on an architecture file.
 * @returns {{severity: 'error'|'warning'|'info', code: string, message: string, path: string}[]}
 */
export function validate(file) {
    const r = spawnSync(process.execPath, [calmBin(), 'validate', '-a', file, '-f', 'json'], {
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024
    })
    const start = r.stdout.indexOf('{')
    if (start < 0) {
        throw new Error(`calm validate produced no report: ${(r.stderr || r.stdout).trim()}`)
    }
    const report = JSON.parse(r.stdout.slice(start))
    return [...(report.jsonSchemaValidationOutputs ?? []), ...(report.spectralSchemaValidationOutputs ?? [])].map(
        (o) => ({ severity: o.severity, code: o.code, message: o.message, path: o.path })
    )
}

/** The fragment file a CALM report path such as /nodes/<id>/name points into, if any. */
export function fileForPath(path, files) {
    const m = /^\/(nodes|relationships|flows)\/([^/]+)/.exec(path ?? '')
    return m ? files.get(m[2]) : undefined
}
