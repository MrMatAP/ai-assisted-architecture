import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const TEMPLATES = new URL('../packages/aia/templates/workflows/', import.meta.url)

test('every instance stub is managed, pinned by a placeholder, and calls a reusable workflow that exists', () => {
    const stubs = readdirSync(TEMPLATES).filter((f) => f.endsWith('.yml')).sort()
    assert.deepEqual(stubs, ['aia-main.yml', 'aia-notify.yml', 'aia-pr.yml'])
    for (const f of stubs) {
        const text = readFileSync(new URL(f, TEMPLATES), 'utf8')
        assert.match(text, /^# managed by aia-bootstrap/, f)
        const m = /uses: MrMatAP\/ai-assisted-architecture\/\.github\/workflows\/([\w-]+\.yml)@__AIA_SHA__ # __AIA_VERSION__/.exec(text)
        assert.ok(m, `${f} calls a reusable workflow pinned by __AIA_SHA__`)
        const reusable = new URL(`../.github/workflows/${m[1]}`, import.meta.url)
        assert.ok(existsSync(reusable), `${m[1]} exists`)
        assert.match(readFileSync(reusable, 'utf8'), /workflow_call:/, `${m[1]} is reusable`)
    }
})

test('the build never cancels a run in progress', () => {
    for (const f of [new URL('aia-main.yml', TEMPLATES), new URL('../.github/workflows/aia-main.yml', import.meta.url)]) {
        assert.match(readFileSync(f, 'utf8'), /cancel-in-progress: false/)
    }
})

test('every skill the methodology specifies is in the plugin, and nothing else', () => {
    const specified = readdirSync(new URL('../docs/skills/', import.meta.url)).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort()
    const skills = new URL('../plugins/aia/skills/', import.meta.url)
    const present = readdirSync(skills, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
    assert.deepEqual(present, specified)
    for (const s of present) {
        const text = readFileSync(new URL(`${s}/SKILL.md`, skills), 'utf8')
        assert.match(text, new RegExp(`^---\\nname: ${s}\\ndescription: .+\\n---\\n`), s)
        assert.match(text, /RULES\.md/, `${s} reads the shared rules`)
    }
})
