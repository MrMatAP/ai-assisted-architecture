import { readFileSync } from 'node:fs'

/** The tooling's own version, from its package.json. */
export function toolingVersion() {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    return pkg.version
}

/**
 * Subcommands, filled in by later slices. Each takes the remaining arguments and returns an exit code.
 * @type {Record<string, (args: string[]) => Promise<number> | number>}
 */
export const commands = {
    assemble: (args) => import('./commands/assemble.mjs').then((m) => m.run(args)),
    verify: (args) => import('./commands/verify.mjs').then((m) => m.run(args)),
    diagram: (args) => import('./commands/diagram.mjs').then((m) => m.run(args)),
    render: (args) => import('./commands/render.mjs').then((m) => m.run(args)),
    sync: (args) => import('./commands/sync.mjs').then((m) => m.run(args)),
    'leak-check': (args) => import('./commands/leak-check.mjs').then((m) => m.run(args)),
    notify: (args) => import('./commands/notify.mjs').then((m) => m.run(args)),
    objections: (args) => import('./commands/objections.mjs').then((m) => m.run(args)),
    ask: (args) => import('./commands/ask.mjs').then((m) => m.run(args)),
    label: (args) => import('./commands/label.mjs').then((m) => m.run(args)),
    challenge: (args) => import('./commands/challenge.mjs').then((m) => m.run(args)),
    challenged: (args) => import('./commands/challenged.mjs').then((m) => m.run(args)),
    bootstrap: (args) => import('./commands/bootstrap.mjs').then((m) => m.run(args)),
    resolution: (args) => import('./commands/resolution.mjs').then((m) => m.run(args)),
    'adr-draft': (args) => import('./commands/adr-draft.mjs').then((m) => m.run(args)),
    'pr-body': (args) => import('./commands/pr-body.mjs').then((m) => m.run(args)),
    handoff: (args) => import('./commands/handoff.mjs').then((m) => m.run(args)),
    'version-bump': (args) => import('./commands/version-bump.mjs').then((m) => m.run(args)),
    unclaim: (args) => import('./commands/unclaim.mjs').then((m) => m.run(args))
}

const USAGE = `Usage: aia <command> [options]

Commands:
${Object.keys(commands)
    .map((c) => `  ${c}`)
    .join('\n')}

Run 'aia <command> --help' for a command's options.

Options:
  --version   print the tooling version
  --help      print this help`

/**
 * Run the command line.
 * @param {string[]} argv arguments after the program name
 * @returns {Promise<number>} exit code
 */
export async function main(argv) {
    const [command, ...rest] = argv
    if (command === '--version' || command === 'version') {
        console.log(toolingVersion())
        return 0
    }
    if (command === undefined || command === '--help' || command === 'help') {
        console.log(USAGE)
        return command === undefined ? 2 : 0
    }
    const run = commands[command]
    if (!run) {
        console.error(`aia: unknown command '${command}'\n\n${USAGE}`)
        return 2
    }
    return await run(rest)
}
