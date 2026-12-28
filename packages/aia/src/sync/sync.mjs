// aia sync (ADR-8): the side effects on GitHub once outputs have merged. Labels follow the model (ADR-10), ADR issues
// get the labels of the elements they name, handed-off elements get an eng-spec issue kept in step with the merged
// rendered spec (ADR-6, ADR-12), and the eng-spec issues of removed elements are closed. Every step compares with
// what is there first, so a second run changes nothing.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { derivedLabels } from '../structure.mjs'

export const PROPOSED = 'Proposed, not yet in the model'
const ID = /^id: (\S+) · /
const MARKER = /\n*<!-- aia:eng-spec id=(\S+) sha=([0-9a-f]+) hash=([0-9a-f]+) -->\s*$/
const PREFIXES = ['component', 'flow', 'external', 'actor']
const hash = (s) => createHash('sha256').update(s.trim()).digest('hex').slice(0, 16)

export const CHALLENGE = 'aia:challenge'
export const CHALLENGED = 'aia:challenged'

/** The spec issues a challenge issue names, from its `Challenges: #n` lines (ADR-76). */
export function challengeTargets(body) {
    return [...(body ?? '').matchAll(/^[ \t]*Challenges:[ \t]*(.+)$/gim)].flatMap((m) => [...m[1].matchAll(/#(\d+)/g)].map((x) => Number(x[1])))
}

/** Open challenge issues by the spec issue number they name. */
export function openChallenges(challengeIssues) {
    const by = new Map()
    for (const c of challengeIssues) {
        if (c.state !== 'open') continue
        for (const n of challengeTargets(c.body)) by.set(n, [...(by.get(n) ?? []), c.number])
    }
    return by
}

/** Whether the body of an eng-spec issue was edited by hand: null without the marker, else the hash comparison (ADR-6). */
export function specEdited(body) {
    const m = MARKER.exec(body ?? '')
    if (!m) return null
    return hash(body.replace(MARKER, '').replaceAll(m[2], '@')) !== m[3]
}

/** The label set the model asks for: name, colour and description per element. */
export function desiredLabels(instance, brand) {
    const colours = brand.labelColours ?? {}
    const byId = new Map([...(instance.doc.nodes ?? []), ...(instance.doc.flows ?? [])].map((n) => [n['unique-id'], n]))
    const labels = derivedLabels(instance.doc, instance.classification).map((l) => {
        const prefix = l.name.split('::')[0]
        return { ...l, color: colours[prefix], description: `id: ${l.id} · ${byId.get(l.id)?.name ?? l.id}` }
    })
    for (const d of Object.keys(instance.config?.roles?.disciplines ?? {}).sort()) {
        labels.push({ name: `discipline::${d}`, id: null, color: colours.discipline, description: `Discipline: ${d}` })
    }
    return labels
}

/** Which ADR removes an element, for "Retired by ADR-n". */
function removedBy(instance, id) {
    return instance.adrs.find((a) => (a.data.removes ?? []).includes(id))?.data.id ?? null
}

function syncLabels(instance, brand, gh, log) {
    const colours = brand.labelColours ?? {}
    const existing = gh.listLabels()
    const byName = new Map(existing.map((l) => [l.name, l]))
    const byId = new Map(existing.filter((l) => ID.test(l.description)).map((l) => [ID.exec(l.description)[1], l]))
    const desired = desiredLabels(instance, brand)
    const wanted = new Set(desired.filter((d) => d.id).map((d) => d.id))
    for (const d of desired) {
        const target = { name: d.name, color: d.color, description: d.description }
        const have = (d.id && byId.get(d.id)) || byName.get(d.name)
        if (!have) {
            gh.createLabel(target)
            log.push(`label: created ${d.name}`)
        } else if (have.name !== d.name || have.color !== d.color || have.description !== d.description) {
            gh.updateLabel(have.name, target)
            const what = have.name !== d.name ? `renamed ${have.name} to ${d.name}` : have.description === PROPOSED ? `adopted ${d.name}` : `updated ${d.name}`
            log.push(`label: ${what}`)
        }
    }
    for (const [id, l] of byId) {
        if (wanted.has(id) || !PREFIXES.includes(l.name.split('::')[0])) continue
        const adr = removedBy(instance, id)
        gh.updateLabel(l.name, { name: l.name, color: colours.retired, description: adr ? `Retired by ${adr}` : 'Retired' })
        log.push(`label: retired ${l.name}`)
    }
    return gh.listLabels()
}

/** Label names of elements, from the model or, for removed elements, from the label that still carries their id. */
function labelNames(instance, brand, labels) {
    const names = new Map(desiredLabels(instance, brand).filter((d) => d.id).map((d) => [d.id, d.name]))
    for (const l of labels) if (ID.test(l.description) && !names.has(ID.exec(l.description)[1])) names.set(ID.exec(l.description)[1], l.name)
    return names
}

function syncAdrIssues(instance, names, gh, log) {
    for (const a of instance.adrs) {
        const n = Number(a.data.issue)
        if (!Number.isInteger(n) || n <= 0) continue
        const want = [...new Set(['introduces', 'changes', 'removes', 'concerns'].flatMap((k) => a.data[k] ?? []).map((id) => names.get(id)).filter(Boolean))].sort()
        if (!want.length) continue
        let issue = null
        try {
            issue = gh.getIssue(n)
        } catch {
            issue = null
        }
        if (!issue) {
            log.push(`issue #${n} of ${a.data.id}: not found; skipped`)
            continue
        }
        const have = new Set(issue.labels)
        const missing = want.filter((w) => !have.has(w))
        if (!missing.length) continue
        gh.addLabels(n, missing)
        log.push(`issue #${n}: labelled ${missing.join(', ')}`)
    }
}

/** Rewrite the rendered spec's relative links to the merged commit, so they work in an issue. */
export function absoluteLinks(text, specPath, { repo, sha }) {
    return text.replace(/\]\(([^)\s]+)\)/g, (m, href) => {
        if (/^(https?:|mailto:|#)/.test(href)) return m
        const path = posix.normalize(posix.join(posix.dirname(specPath), href))
        const kind = /\.(svg|png)$/i.test(path) ? 'raw' : 'blob'
        return `](https://github.com/${repo}/${kind}/${sha}/${path})`
    })
}

/** The rendered spec without what belongs to the page: the version footer and the navigation line. */
export function issueText(page) {
    return page
        .replace(/\n---\n\n\*Architecture [^\n]*\*\s*$/, '')
        .replace(/^Source: [^\n]*· \[Contents\]\([^)]*\)\s*$/m, '')
        .replace(/^> \[!WARNING\]\n> \*\*PREVIEW[^\n]*\n+/, '')
        .trim()
}

/** Requirement ids and texts, and flow names, from a rendered spec, for the change comment. */
function digest(body) {
    const reqs = new Map([...body.matchAll(/^- \*\*(R-\d+)\*\* (.*)$/gm)].map((m) => [m[1], m[2].trim()]))
    const flows = new Set([...(/^## Flows\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body)?.[1] ?? '').matchAll(/^- \[([^\]]+)\]/gm)].map((m) => m[1]))
    return { reqs, flows }
}

export function changeSummary(before, after) {
    const a = digest(before)
    const b = digest(after)
    const lines = []
    const added = [...b.reqs.keys()].filter((r) => !a.reqs.has(r))
    const altered = [...b.reqs.keys()].filter((r) => a.reqs.has(r) && a.reqs.get(r) !== b.reqs.get(r))
    const dropped = [...a.reqs.keys()].filter((r) => !b.reqs.has(r))
    if (added.length) lines.push(`- Requirements added: ${added.join(', ')}`)
    if (altered.length) lines.push(`- Requirements altered: ${altered.join(', ')}`)
    if (dropped.length) lines.push(`- Requirements removed: ${dropped.join(', ')}`)
    const joined = [...b.flows].filter((f) => !a.flows.has(f))
    const left = [...a.flows].filter((f) => !b.flows.has(f))
    if (joined.length) lines.push(`- Flows joined: ${joined.join(', ')}`)
    if (left.length) lines.push(`- Flows left: ${left.join(', ')}`)
    return lines.length ? lines : ['- Other details of the rendered spec changed']
}

function syncSpecs(instance, names, gh, log, { repo, sha, outputs }) {
    const { root, doc, specs, classification: cls } = instance
    const all = gh.listIssues('eng-spec')
    const challenged = openChallenges(gh.listIssues(CHALLENGE))
    const issues = new Map()
    for (const i of all) {
        const m = MARKER.exec(i.body)
        if (m) issues.set(m[1], i)
    }
    const flowsOf = (id) => {
        const inside = new Set([id, ...(cls.containers.get(id) ?? [])])
        const ends = new Map((doc.relationships ?? []).map((r) => {
            const t = r['relationship-type'] ?? {}
            return [r['unique-id'], t.connects ? [t.connects.source?.node, t.connects.destination?.node] : t.interacts ? [t.interacts.actor, ...(t.interacts.nodes ?? [])] : []]
        }))
        return (doc.flows ?? []).filter((f) => (f.transitions ?? []).some((t) => (ends.get(t['relationship-unique-id']) ?? []).some((n) => inside.has(n)))).map((f) => f['unique-id'])
    }
    // Flows first, so component issues can link to their flows' issues.
    for (const kind of ['flows', 'components']) {
        for (const [id, spec] of [...specs[kind]].sort(([a], [b]) => (a < b ? -1 : 1))) {
            if (!spec.data.handed_off) continue
            const key = `${kind}/${id}`
            const rendered = `${outputs}/specs/${kind}/${id}.md`
            if (!existsSync(join(root, rendered))) {
                log.push(`eng-spec ${key}: no rendered spec at ${rendered}; skipped`)
                continue
            }
            const flowIssues = kind === 'components' ? flowsOf(id).map((f) => issues.get(`flows/${f}`)).filter(Boolean).map((i) => `#${i.number}`) : []
            const content = [
                absoluteLinks(issueText(readFileSync(join(root, rendered), 'utf8')), rendered, { repo, sha }),
                flowIssues.length ? `Flow issues: ${flowIssues.join(', ')}` : null,
                `<sub>Rendered from [${spec.file}](https://github.com/${repo}/blob/${sha}/${spec.file}). This issue belongs to the methodology: discuss in comments; changes go through a decision.</sub>`
            ]
                .filter(Boolean)
                .join('\n\n')
            const node = (doc.nodes ?? []).find((n) => n['unique-id'] === id) ?? (doc.flows ?? []).find((f) => f['unique-id'] === id)
            const labels = ['eng-spec', names.get(id), ...(kind === 'components' ? flowsOf(id).map((f) => names.get(f)) : [])].filter(Boolean)
            const owner = spec.data.owners?.engineering
            const existing = issues.get(key)
            // The hash covers what the methodology renders, without the commit, so a new commit alone changes nothing.
            const h = hash(content.replaceAll(sha, '@'))
            const body = `${content}\n\n<!-- aia:eng-spec id=${key} sha=${sha} hash=${h} -->`
            if (!existing) {
                const created = gh.createIssue({ title: `Engineering spec: ${node?.name ?? id}`, body, labels, assignees: owner ? [owner] : [] })
                issues.set(key, created)
                log.push(`eng-spec ${key}: published #${created.number}`)
                continue
            }
            const [, , oldSha, stored] = MARKER.exec(existing.body)
            const current = existing.body.replace(MARKER, '')
            const edited = hash(current.replaceAll(oldSha, '@')) !== stored
            const changed = h !== stored
            if (!changed && !edited) continue
            const notes = []
            if (edited) notes.push(`The body of this issue was edited by hand; it belongs to the methodology and has been restored. ${challenged.has(existing.number) ? `An open challenge exists (${challenged.get(existing.number).map((n) => `#${n}`).join(', ')}).` : 'No open challenge links this issue: open one with the `aia:challenge` label and a `Challenges: #' + existing.number + '` line.'} Propose changes through a decision.`)
            if (changed) notes.push(`Updated from ${sha.slice(0, 7)}:\n${changeSummary(current, content).join('\n')}`)
            gh.updateIssue(existing.number, { body, state: 'open' })
            gh.comment(existing.number, `${owner ? `@${owner} ` : ''}${notes.join('\n\n')}`)
            log.push(`eng-spec ${key}: ${[edited ? 'restored a hand edit' : null, changed ? 'updated' : null].filter(Boolean).join(' and ')} #${existing.number}`)
        }
    }
    // aia:challenged follows the open challenges (ADR-76).
    for (const [key, i] of issues) {
        if (i.state === 'closed' && !(doc.nodes ?? []).concat(doc.flows ?? []).some((n) => n['unique-id'] === key.split('/')[1])) continue
        const has = i.labels.includes(CHALLENGED)
        const want = challenged.has(i.number)
        if (want && !has) {
            gh.addLabels(i.number, [CHALLENGED])
            log.push(`eng-spec ${key}: labelled ${CHALLENGED} #${i.number}`)
        } else if (!want && has) {
            gh.removeLabel(i.number, CHALLENGED)
            log.push(`eng-spec ${key}: removed ${CHALLENGED} #${i.number}`)
        }
    }
    // Close the issues of removed elements.
    const present = new Set([...(doc.nodes ?? []), ...(doc.flows ?? [])].map((n) => n['unique-id']))
    for (const [key, i] of issues) {
        const id = key.split('/')[1]
        if (present.has(id) || i.state === 'closed') continue
        const adr = removedBy(instance, id)
        gh.comment(i.number, adr ? `Removed by ${adr}.` : 'The element was removed from the model.')
        gh.updateIssue(i.number, { state: 'closed', state_reason: 'completed' })
        log.push(`eng-spec ${key}: closed #${i.number}`)
    }
}

/**
 * Bring GitHub in line with the merged outputs.
 * @returns {string[]} what was changed, one line each; empty when nothing was
 */
export function sync(instance, brand, gh, { repo, sha, outputs = 'docs/architecture' }) {
    const log = []
    const labels = syncLabels(instance, brand, gh, log)
    if (!labels.some((l) => l.name === 'eng-spec')) {
        gh.createLabel({ name: 'eng-spec', color: '0e8a16', description: 'Engineering spec, kept in step by the build' })
        log.push('label: created eng-spec')
    }
    const names = labelNames(instance, brand, gh.listLabels())
    syncAdrIssues(instance, names, gh, log)
    syncSpecs(instance, names, gh, log, { repo, sha, outputs })
    return log
}
