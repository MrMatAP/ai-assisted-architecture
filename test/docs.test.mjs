import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { DEFAULTS } from '../packages/aia/src/bootstrap.mjs'
import { check as checkWorkflowVariants } from '../scripts/workflow-variants.mjs'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8')
const GUIDE = 'docs/user-guide'
const PAGES = [...readdirSync(path.join(ROOT, GUIDE)).filter((f) => f.endsWith('.md')).map((f) => `${GUIDE}/${f}`), 'README.md']

/** Lines of a Markdown file outside fenced code blocks. */
function prose(text) {
    let fenced = false
    return text.split('\n').map((line) => {
        if (/^\s*```/.test(line)) {
            fenced = !fenced
            return ''
        }
        return fenced ? '' : line
    })
}

/** The anchors GitHub gives the headings of a Markdown file. */
function anchors(text) {
    const seen = new Map()
    const out = new Set()
    for (const line of prose(text)) {
        const m = /^#{1,6}\s+(.*?)\s*#*$/.exec(line)
        if (!m) continue
        const base = m[1].replace(/`/g, '').toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s/g, '-')
        const n = seen.get(base) ?? 0
        seen.set(base, n + 1)
        out.add(n === 0 ? base : `${base}-${n}`)
    }
    return out
}

function links(page) {
    const found = []
    for (const line of prose(read(page))) {
        for (const m of line.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
            if (!/^[a-z][a-z0-9+.-]*:/i.test(m[1])) found.push(m[1])
        }
    }
    return found
}

test('every relative link and anchor in the user guide and the README resolves', () => {
    const broken = []
    for (const page of PAGES) {
        for (const link of links(page)) {
            const [file, anchor] = link.split('#')
            const target = file === '' ? page : path.posix.normalize(path.posix.join(path.posix.dirname(page), file))
            if (!existsSync(path.join(ROOT, target))) {
                broken.push(`${page}: ${link}`)
            } else if (anchor && target.endsWith('.md') && !anchors(read(target)).has(anchor)) {
                broken.push(`${page}: ${link} (no such heading)`)
            }
        }
    }
    assert.deepEqual(broken, [])
})

test('the user guide and the README link no ADR that another ADR supersedes', () => {
    const adrs = readdirSync(path.join(ROOT, 'docs/adr')).filter((f) => f.endsWith('.md'))
    const superseded = new Set()
    for (const f of adrs) {
        const m = /^supersedes:\s*\[(.*)\]/m.exec(read(`docs/adr/${f}`))
        if (!m) continue
        for (const id of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
            const n = Number(id.replace(/^ADR-/, ''))
            superseded.add(String(n).padStart(4, '0'))
        }
    }
    const offending = []
    for (const page of PAGES) {
        for (const link of links(page)) {
            const m = /docs\/adr\/(\d{4})-|\.\.\/adr\/(\d{4})-/.exec(link) ?? /(?:^|\/)adr\/(\d{4})-/.exec(link)
            const id = m && (m[1] ?? m[2])
            if (id && superseded.has(id)) offending.push(`${page}: ${link}`)
        }
    }
    assert.deepEqual(offending, [])
})

test('the introduction carries the version marker the release build stamps', () => {
    assert.match(read(`${GUIDE}/introduction.md`), /<!-- aia:version -->.+<!-- \/aia:version -->/)
})

test('every specified skill has a row in the reference', () => {
    const reference = read(`${GUIDE}/reference.md`)
    const missing = readdirSync(path.join(ROOT, 'docs/skills'))
        .filter((f) => f.endsWith('.md'))
        .map((f) => f.slice(0, -3))
        .filter((skill) => !reference.includes(`| \`/aia:${skill}\``))
    assert.deepEqual(missing, [])
})

test('every default key of aia.json has a row in the reference', () => {
    const reference = read(`${GUIDE}/reference.md`)
    const documented = new Set([...reference.matchAll(/^\| `([\w.]+)`/gm)].map((m) => m[1]))
    const paths = []
    const walk = (value, prefix) => {
        for (const [key, v] of Object.entries(value)) {
            const p = prefix ? `${prefix}.${key}` : key
            if (v !== null && typeof v === 'object' && Object.keys(v).length > 0 && !documented.has(p)) walk(v, p)
            else paths.push(p)
        }
    }
    walk(DEFAULTS, '')
    assert.deepEqual(paths.filter((p) => !documented.has(p)), [])
})

test('the paths and scripts the README names exist', () => {
    const readme = read('README.md')
    const missing = []
    for (const m of readme.matchAll(/^\| `([^`]+)`\s+\|/gm)) {
        const p = m[1]
        if (p.includes('*')) {
            const dir = path.join(ROOT, path.dirname(p))
            const re = new RegExp(`^${path.basename(p).replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`)
            if (!existsSync(dir) || !readdirSync(dir).some((f) => re.test(f))) missing.push(p)
        } else if (!existsSync(path.join(ROOT, p))) {
            missing.push(p)
        }
    }
    for (const m of readme.matchAll(/node (scripts\/[\w.-]+\.mjs)/g)) {
        if (!existsSync(path.join(ROOT, m[1]))) missing.push(m[1])
    }
    assert.deepEqual(missing, [])
})

test('the workflow diagram\'s role variants are in step with it (run npm run workflow-variants)', () => {
    assert.deepEqual(checkWorkflowVariants(), [])
})
