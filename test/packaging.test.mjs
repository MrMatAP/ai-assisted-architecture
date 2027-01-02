import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { check } from '../scripts/package-agents.mjs'

const PLUGIN = fileURLToPath(new URL('../plugins/aia/', import.meta.url))
const skills = readdirSync(join(PLUGIN, 'skills'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
const definitions = readdirSync(join(PLUGIN, 'agent-definitions')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3))

test('the generated packaging is in step with its sources (run npm run package-agents)', () => {
    assert.deepEqual(check(), [])
})

test('every skill carries its launcher and the shared rules (ADR-77)', () => {
    for (const s of skills) {
        assert.ok(existsSync(join(PLUGIN, 'skills', s, 'scripts', 'aia.mjs')), `${s}: scripts/aia.mjs`)
        assert.ok(existsSync(join(PLUGIN, 'skills', s, 'references', 'RULES.md')), `${s}: references/RULES.md`)
    }
})

test('no shared skill or rule names one agent\'s variables (ADR-77)', () => {
    const texts = [join(PLUGIN, 'RULES.md'), ...skills.map((s) => join(PLUGIN, 'skills', s, 'SKILL.md'))]
    for (const f of texts) assert.doesNotMatch(readFileSync(f, 'utf8'), /\$\{CLAUDE_|\$\{PLUGIN_ROOT/, f)
})

test('every skill that calls a narrative agent ships the style and the rules, and passes them (ADR-100)', () => {
    const callers = skills.filter((s) => definitions.some((d) => readFileSync(join(PLUGIN, 'skills', s, 'SKILL.md'), 'utf8').includes(d)))
    assert.deepEqual(callers.sort(), ['catchup', 'discover', 'start', 'verify'])
    for (const s of callers) {
        for (const f of ['NARRATIVE-STYLE.md', 'RULES.md']) {
            assert.ok(existsSync(join(PLUGIN, 'skills', s, 'references', f)), `${s}: references/${f}`)
            assert.match(readFileSync(join(PLUGIN, 'skills', s, 'SKILL.md'), 'utf8'), new RegExp(`<skill>/references/${f.replace('.', '\\.')}`), `${s} passes ${f}`)
        }
    }
    for (const d of definitions) assert.doesNotMatch(readFileSync(join(PLUGIN, 'agent-definitions', `${d}.md`), 'utf8'), /root of the aia plugin/, d)
})

test('every narrative agent is packaged for each agent, and the manifests agree (ADR-77)', () => {
    assert.deepEqual(definitions.sort(), ['aia-narrative-reviewer', 'aia-narrative-writer'])
    for (const d of definitions) {
        assert.ok(existsSync(join(PLUGIN, 'agents', `${d}.md`)), `agents/${d}.md`)
        assert.ok(existsSync(join(PLUGIN, 'codex', 'agents', `${d}.toml`)), `codex/agents/${d}.toml`)
    }
    assert.match(readFileSync(join(PLUGIN, 'agents', 'aia-narrative-reviewer.md'), 'utf8'), /^tools: Read, Glob, Grep, Bash$/m)
    const claude = JSON.parse(readFileSync(join(PLUGIN, '.claude-plugin', 'plugin.json'), 'utf8'))
    const codex = JSON.parse(readFileSync(join(PLUGIN, '.codex-plugin', 'plugin.json'), 'utf8'))
    assert.equal(codex.version, claude.version)
    assert.equal(codex.name, claude.name)
})

test('a skill\'s launcher copy finds the plugin and the instance root from a subfolder (ADR-77)', (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'aia-pkg-'))
    t.after(() => rmSync(dir, { recursive: true }))
    spawnSync('git', ['init', '-q', dir])
    mkdirSync(join(dir, 'drafted', 'adr'), { recursive: true })
    const launcher = join(PLUGIN, 'skills', 'verify', 'scripts', 'aia.mjs')
    const r = spawnSync(process.execPath, [launcher, 'launcher'], { cwd: join(dir, 'drafted', 'adr'), encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    const info = JSON.parse(r.stdout)
    assert.equal(info.project, spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, encoding: 'utf8' }).stdout.trim())
    assert.equal(info.plugin, JSON.parse(readFileSync(join(PLUGIN, '.claude-plugin', 'plugin.json'), 'utf8')).version)
})
