// Spec sources (ADR-6): drafted/specs/components/<id>.md and drafted/specs/flows/<id>.md.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { splitFrontMatter } from './frontmatter.mjs'

function section(body, title) {
    const m = new RegExp(`^##\\s+${title}\\s*$([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, 'm').exec(body)
    return m ? m[1] : ''
}

/** Items such as "- **R-1** text" with their indented "*Key:* value" lines. */
function items(text, prefix) {
    const result = []
    let current = null
    for (const line of text.split('\n')) {
        const head = new RegExp(`^-\\s+\\*\\*(${prefix}-\\d+)\\*\\*\\s*(.*)$`).exec(line)
        if (head) {
            current = { id: head[1], text: head[2].trim(), from: [], satisfies: [], success: null }
            result.push(current)
            continue
        }
        const field = /^\s+-\s+\*([A-Za-z]+):\*\s*(.*)$/.exec(line)
        if (current && field) {
            const [, key, value] = field
            const values = value
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean)
            if (key === 'From') current.from.push(...values)
            else if (key === 'Satisfies') current.satisfies.push(...values)
            else if (key === 'Success') current.success = value.trim() || null
        }
    }
    return result
}

/** Parse one spec source. */
export function parseSpec(text) {
    const { data, body } = splitFrontMatter(text)
    return {
        data: data ?? {},
        stories: items(section(body, 'User stories'), 'US'),
        requirements: items(section(body, 'Requirements'), 'R')
    }
}

/** Every spec source of an instance, keyed by kind and element id. */
export function loadSpecs(root) {
    const specs = { components: new Map(), flows: new Map() }
    for (const kind of ['components', 'flows']) {
        const dir = join(root, 'drafted', 'specs', kind)
        if (!existsSync(dir)) continue
        for (const f of readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
            const id = f.slice(0, -3)
            specs[kind].set(id, { file: `drafted/specs/${kind}/${f}`, ...parseSpec(readFileSync(join(dir, f), 'utf8')) })
        }
    }
    return specs
}
