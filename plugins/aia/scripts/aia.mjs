#!/usr/bin/env node
// Launcher for the aia tooling (ADR-24). Skills call it as
//   node "${CLAUDE_PLUGIN_ROOT}/scripts/aia.mjs" --project "${CLAUDE_PROJECT_DIR}" <command> [args]
// It reads the methodology release pinned in the instance's aia.json and runs the tooling package at exactly that
// version through npx, warning when the plugin itself is a different release. Node built-ins only: the plugin has no
// dependencies of its own.
//
// AIA_TOOLING_PATH, when set, runs a local checkout of the tooling package instead of npx (for developing the
// methodology itself).
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PACKAGE = '@mrmatap/aia'
const PLUGIN_ROOT = resolve(import.meta.dirname, '..')

function pluginVersion() {
    return JSON.parse(readFileSync(join(PLUGIN_ROOT, '.claude-plugin', 'plugin.json'), 'utf8')).version
}

function isDevVersion(v) {
    return /-dev|\.dev\d*$/.test(v)
}

/** Split off the launcher's own options; everything after them goes to the tooling. */
function parseArgs(argv) {
    let project = process.cwd()
    const rest = [...argv]
    while (rest.length) {
        if (rest[0] === '--project') {
            rest.shift()
            project = rest.shift()
            if (!project) throw new Error('--project needs a directory')
        } else if (rest[0].startsWith('--project=')) {
            project = rest.shift().slice('--project='.length)
        } else {
            break
        }
    }
    return { project: resolve(project), args: rest }
}

/** The pinned methodology release, or null outside an instance. */
function pinnedVersion(project) {
    const file = join(project, 'aia.json')
    if (!existsSync(file)) return null
    const config = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof config.methodology !== 'string' || !/^\d+\.\d+\.\d+$/.test(config.methodology)) {
        throw new Error(`${file}: "methodology" must be an exact release such as "1.4.0"`)
    }
    return config.methodology
}

/** Decide which tooling to run and with what. */
export function resolveTooling(project, env = process.env) {
    const plugin = pluginVersion()
    const pinned = pinnedVersion(project)
    const version = pinned ?? plugin
    const warnings = []
    if (pinned === null) {
        warnings.push(`no aia.json in ${project}: using the plugin's own release ${plugin}`)
    } else if (pinned !== plugin && !isDevVersion(plugin)) {
        warnings.push(
            `the plugin is release ${plugin} but this instance pins ${pinned}; the tooling runs at ${pinned}, ` +
                'while the skill instructions come from the plugin'
        )
    }
    if (env.AIA_TOOLING_PATH) {
        const bin = join(resolve(env.AIA_TOOLING_PATH), 'bin', 'aia.mjs')
        return { plugin, pinned, version, warnings, source: bin, command: process.execPath, prefix: [bin] }
    }
    const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx'
    return {
        plugin,
        pinned,
        version,
        warnings,
        source: `${PACKAGE}@${version}`,
        command: npx,
        prefix: ['--yes', `${PACKAGE}@${version}`]
    }
}

function main(argv) {
    let project, args, tooling
    try {
        ;({ project, args } = parseArgs(argv))
        tooling = resolveTooling(project)
    } catch (e) {
        console.error(`aia launcher: ${e.message}`)
        return 2
    }
    for (const w of tooling.warnings) console.error(`aia launcher: warning: ${w}`)
    if (args[0] === 'launcher') {
        console.log(
            JSON.stringify(
                { project, plugin: tooling.plugin, pinned: tooling.pinned, tooling: tooling.source },
                null,
                2
            )
        )
        return 0
    }
    const r = spawnSync(tooling.command, [...tooling.prefix, ...args], { cwd: project, stdio: 'inherit' })
    if (r.error) {
        console.error(`aia launcher: could not run ${tooling.source}: ${r.error.message}`)
        return 1
    }
    return r.status ?? 1
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    process.exitCode = main(process.argv.slice(2))
}
