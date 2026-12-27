import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const FIXTURE = fileURLToPath(new URL('./fixtures/library', import.meta.url))

/** A scratch copy of the library fixture, removed after the test. */
export function copyFixture(t) {
    const dir = mkdtempSync(join(tmpdir(), 'aia-test-'))
    cpSync(FIXTURE, dir, { recursive: true })
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    return dir
}

export function editJson(file, edit) {
    const json = JSON.parse(readFileSync(file, 'utf8'))
    edit(json)
    writeFileSync(file, JSON.stringify(json, null, 2) + '\n')
}

export function editText(file, edit) {
    writeFileSync(file, edit(readFileSync(file, 'utf8')))
}

export function sh(dir, ...args) {
    const r = spawnSync(args[0], args.slice(1), { cwd: dir, encoding: 'utf8' })
    if (r.status !== 0) throw new Error(`${args.join(' ')}: ${r.stderr}`)
    return r.stdout
}

/** Make dir a git repository with everything committed on main. */
export function gitInit(dir) {
    sh(dir, 'git', 'init', '-q', '-b', 'main')
    sh(dir, 'git', '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'add', '-A')
    sh(dir, 'git', '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'base')
}

export function commit(dir, message = 'change') {
    sh(dir, 'git', 'add', '-A')
    sh(dir, 'git', '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', message)
}
