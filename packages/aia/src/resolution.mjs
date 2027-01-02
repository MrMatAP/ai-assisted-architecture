// The resolution comment (ADR-11): the one template every resolved ticket uses, so a decision can be drafted from it.
import { parse } from 'yaml'

export const SECTIONS = ['Decision', 'Elements', 'User stories', 'Alternatives', 'Follow-ups', 'Contributors']
const KINDS = ['introduces', 'changes', 'removes', 'concerns']
const none = (s) => /^\s*(none|n\/a|-)\s*\.?\s*$/i.test(s)

function bullets(text) {
    const items = []
    for (const line of text.split('\n')) {
        const m = /^\s*(?:[-*]|\d+\.)\s+(.*)$/.exec(line)
        if (m) items.push(m[1].trim())
        else if (items.length && /^\s{2,}\S/.test(line)) items[items.length - 1] += ` ${line.trim()}`
    }
    return items.filter((i) => !none(i))
}

/**
 * Parse a resolution comment. Returns null when the text is not one; otherwise its sections, with problems for what
 * /aia:start cannot draft from.
 */
export function parseResolution(text) {
    if (!/^##\s+Resolution\s*$/m.test(text)) return null
    const body = text.slice(text.search(/^##\s+Resolution\s*$/m))
    const sections = {}
    const re = /^###\s+(.+?)\s*$/gm
    const heads = [...body.matchAll(re)]
    heads.forEach((h, i) => {
        sections[h[1].trim()] = body.slice(h.index + h[0].length, i + 1 < heads.length ? heads[i + 1].index : undefined).replace(/^\n+|\s+$/g, '')
    })
    const problems = SECTIONS.filter((s) => !(s in sections)).map((s) => `the section "${s}" is missing`)
    const elements = Object.fromEntries(KINDS.map((k) => [k, []]))
    for (const item of bullets(sections.Elements ?? '')) {
        const m = /^(introduces|changes|removes|concerns)\s*:\s*(.*)$/i.exec(item)
        if (!m) continue
        elements[m[1].toLowerCase()].push(
            ...m[2]
                .split(/[,\s]+/)
                .map((x) => x.replace(/[`*]/g, '').trim())
                .filter((x) => x && !none(x))
        )
    }
    const decision = bullets(sections.Decision ?? '')
    if (!decision.length) problems.push('the decision has no points')
    const terms = decision.flatMap((d) => {
        const m = /^Term \*([^*]+)\*:\s*(.+)$/.exec(d)
        return m ? [{ term: m[1].trim(), definition: m[2].trim() }] : []
    })
    const contributors = bullets(sections.Contributors ?? '').map((c) => {
        if (c.startsWith('{')) {
            try {
                return parse(c)
            } catch {
                return c
            }
        }
        // "Olu (via @carol)", the readable form of { name, via } (#103).
        const relayed = /^(.+?)\s+\(via\s+@?([A-Za-z0-9-]+)\)$/.exec(c)
        if (relayed) return { name: relayed[1].trim(), via: relayed[2] }
        // "@login (a note)": the note is for readers; the login is the contributor (#176).
        const noted = /^@?([A-Za-z0-9-]+)\s+\(.*\)$/.exec(c)
        return noted ? noted[1] : c.replace(/^@/, '')
    })
    for (const c of contributors) {
        const ok = typeof c === 'string' ? /^[A-Za-z0-9-]+$/.test(c) : c && typeof c.name === 'string' && /^[A-Za-z0-9-]+$/.test(c.via ?? '')
        if (!ok) problems.push(`the contributor "${typeof c === 'string' ? c : JSON.stringify(c)}" is not a GitHub login, "@login (note)", "Name (via @login)" or { name, via }`)
    }
    // The optional Dissent section (ADR-119): "@priya (privacy): <position>, because <reason>. Settled by the lead
    // architect: <decision>." One entry per position the lead architect settled.
    const dissent = bullets(sections.Dissent ?? '').map((text) => {
        const m = /^@?([^(:]+?)\s*(?:\(([^)]*)\))?\s*:/.exec(text)
        return { person: m ? m[1].trim() : null, discipline: m?.[2]?.trim() ?? null, text }
    })
    const followUps = bullets(sections['Follow-ups'] ?? '').flatMap((f) => (/#(\d+)/.exec(f) ? [Number(/#(\d+)/.exec(f)[1])] : []))
    return {
        decision,
        elements,
        stories: bullets(sections['User stories'] ?? ''),
        alternatives: bullets(sections.Alternatives ?? ''),
        followUps,
        contributors,
        dissent,
        terms,
        problems
    }
}
