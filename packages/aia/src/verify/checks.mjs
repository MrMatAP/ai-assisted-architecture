// The deterministic checks of aia verify (ADR-7). Each check reads an instance's files and returns findings; none
// uses the network. Checks that need GitHub data (logins, approvals, proposed labels, issue states) are not here.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { stringify } from '../json.mjs'
import { brandProblem, paths } from '../project.mjs'
import { splitFrontMatter } from '../frontmatter.mjs'
import { loadSpecs } from '../specs.mjs'
import { boundaryRelationships, classify, derivedLabels } from '../structure.mjs'
import { directives, narrativeFile, needsNarrative, SECTIONS } from '../arc42.mjs'
import { assembleProject } from '../commands/assemble.mjs'
import { externalEnd, hasContract, proposalFiles, proposalProblem, specificationProblem } from '../contracts.mjs'
import { finding } from './codes.mjs'
import { APPROVALS } from './github-checks.mjs'

const ID_LISTS = ['introduces', 'changes', 'removes', 'concerns']

/** Everything the checks look at, read once. */
export function loadInstance(root, { validateWithCalm = true } = {}) {
    const p = paths(root)
    const assembled = assembleProject(root, { validateWithCalm })
    const specs = loadSpecs(root)
    let config = null
    let configError = null
    if (existsSync(p.config)) {
        try {
            config = JSON.parse(readFileSync(p.config, 'utf8'))
        } catch (e) {
            configError = e.message
        }
    } else configError = 'aia.json is missing'
    const adrs = existsSync(p.adr)
        ? readdirSync(p.adr)
              .filter((f) => /^\d{4}-.+\.md$/.test(f))
              .sort()
              .map((f) => {
                  const { data } = splitFrontMatter(readFileSync(join(p.adr, f), 'utf8'))
                  return { file: `drafted/adr/${f}`, data: data ?? {} }
              })
        : []
    const viewsDir = join(root, 'drafted', 'views')
    const views = existsSync(viewsDir)
        ? readdirSync(viewsDir)
              .filter((f) => f.endsWith('.json'))
              .sort()
              .map((f) => ({ name: f.slice(0, -5), file: `drafted/views/${f}`, ...JSON.parse(readFileSync(join(viewsDir, f), 'utf8')) }))
        : []
    const deferralsFile = join(root, 'src', 'deferrals.yml')
    const deferrals = existsSync(deferralsFile) ? (parse(readFileSync(deferralsFile, 'utf8')) ?? []) : []
    const classification = classify(assembled.doc, new Set(specs.components.keys()))
    return { root, config, configError, assembled, doc: assembled.doc, specs, adrs, views, deferrals, classification }
}

function elementIds(doc) {
    return new Set([...(doc.nodes ?? []), ...(doc.relationships ?? []), ...(doc.flows ?? [])].map((e) => e['unique-id']))
}

const adrId = (a) => a.data.id ?? a.file

export function checkAssembly({ assembled, root }) {
    const findings = []
    for (const p of assembled.problems) {
        if (p.severity !== 'error') continue
        if (p.naming) findings.push(finding('AIA-E007', p.id, p.message, p.file))
        else findings.push(finding('AIA-E001', p.file ?? 'model', p.message, p.file))
    }
    for (const [id, file] of assembled.files) {
        const text = readFileSync(join(root, file), 'utf8')
        try {
            if (text !== stringify(JSON.parse(text))) {
                findings.push(finding('AIA-E007', id, 'not in canonical form (key order, 2-space indent, final newline)', file))
            }
        } catch {
            /* reported as E001 */
        }
    }
    return findings
}

export function checkConfig({ config, configError }) {
    if (configError) return [finding('AIA-E015', 'aia.json', configError, 'aia.json')]
    const findings = []
    if (!/^\d+\.\d+$/.test(config.version ?? '')) findings.push(finding('AIA-E015', 'version', '"version" must be major.minor, such as "2.1"', 'aia.json'))
    if (!/^\d+\.\d+\.\d+$/.test(config.methodology ?? '')) findings.push(finding('AIA-E015', 'methodology', '"methodology" must be an exact release, such as "1.4.0"', 'aia.json'))
    const brand = brandProblem(config.brand)
    if (brand) findings.push(finding('AIA-E015', 'brand', `"brand" ${brand}, such as "src/brand"`, 'aia.json'))
    const review = config.review ?? {}
    if (review.approvals !== undefined && !APPROVALS.includes(review.approvals)) findings.push(finding('AIA-E015', 'review.approvals', `"review.approvals" must be one of ${APPROVALS.map((a) => `"${a}"`).join(', ')}`, 'aia.json'))
    if (review.approvals !== undefined && review.enforce !== undefined) findings.push(finding('AIA-E015', 'review.enforce', '"review.enforce" and "review.approvals" are both set; remove "review.enforce", which "review.approvals" replaces (ADR-120)', 'aia.json'))
    return findings
}

export function checkComponents({ doc, classification }) {
    const findings = []
    const byId = new Map((doc.nodes ?? []).map((n) => [n['unique-id'], n]))
    for (const [id, comps] of classification.componentOf) {
        if (comps.length !== 1) {
            const where = comps.length ? `belongs to ${comps.join(', ')}` : 'belongs to no component'
            findings.push(finding('AIA-E004', id, `internal node '${byId.get(id)?.name ?? id}' ${where}`))
        }
    }
    return findings
}

export function checkLabels({ doc, classification }) {
    const findings = []
    const seen = new Map()
    for (const { name, id } of derivedLabels(doc, classification)) {
        if (name.length > 50) findings.push(finding('AIA-E005', id, `label '${name}' is longer than 50 characters`))
        if (seen.has(name)) findings.push(finding('AIA-E005', [seen.get(name), id], `label '${name}' would belong to both '${seen.get(name)}' and '${id}'`))
        else seen.set(name, id)
    }
    return findings
}

export function checkAdrReferences({ doc, adrs }) {
    const ids = elementIds(doc)
    const removed = new Set(adrs.flatMap((a) => a.data.removes ?? []))
    const findings = []
    for (const a of adrs) {
        for (const list of ['introduces', 'changes', 'concerns']) {
            for (const id of a.data[list] ?? []) {
                if (!ids.has(id) && !removed.has(id)) {
                    findings.push(finding('AIA-E006', [adrId(a), id], `${adrId(a)} ${list} '${id}', which is not in the model`, a.file))
                }
            }
        }
    }
    // An element is introduced once; a later decision changes it (#148). Removing it in between allows it again.
    const num = (a) => Number(/\d+/.exec(String(adrId(a)))?.[0] ?? Infinity)
    const introducedBy = new Map()
    for (const a of [...adrs].sort((x, y) => num(x) - num(y))) {
        for (const id of a.data.removes ?? []) introducedBy.delete(id)
        for (const id of a.data.introduces ?? []) {
            const first = introducedBy.get(id)
            if (first) findings.push(finding('AIA-W012', [adrId(a), id], `${adrId(a)} introduces '${id}', which ${first} already introduced; list it under changes`, a.file))
            else introducedBy.set(id, adrId(a))
        }
    }
    return findings
}

export function checkSpecs({ doc, classification, specs, adrs }) {
    const findings = []
    const adrById = new Map(adrs.map((a) => [adrId(a), a]))
    const concerns = (a, id) => ID_LISTS.some((l) => (a.data[l] ?? []).includes(id))
    const requirementIds = new Set()
    for (const kind of ['components', 'flows']) {
        for (const [id, s] of specs[kind]) for (const r of s.requirements) requirementIds.add(`${id}/${r.id}`)
    }
    const components = [...classification.kind].filter(([, k]) => k === 'component').map(([id]) => id)
    for (const id of components) {
        if (!specs.components.has(id)) findings.push(finding('AIA-E008', id, `component '${id}' has no spec source drafted/specs/components/${id}.md`))
    }
    for (const f of doc.flows ?? []) {
        const id = f['unique-id']
        if (!specs.flows.has(id)) findings.push(finding('AIA-E008', id, `flow '${id}' has no spec source drafted/specs/flows/${id}.md`))
    }
    for (const kind of ['components', 'flows']) {
        for (const [id, s] of specs[kind]) {
            for (const r of s.requirements) {
                for (const from of r.from) {
                    const a = adrById.get(from)
                    if (!a) findings.push(finding('AIA-E009', `${id}/${r.id}`, `${id}/${r.id} is from ${from}, which does not exist`, s.file))
                    else if (!concerns(a, id)) findings.push(finding('AIA-E009', `${id}/${r.id}`, `${id}/${r.id} is from ${from}, which does not concern '${id}'`, s.file))
                }
                for (const sat of r.satisfies) {
                    if (!requirementIds.has(sat)) findings.push(finding('AIA-E009', `${id}/${r.id}`, `${id}/${r.id} satisfies ${sat}, which does not exist`, s.file))
                }
            }
        }
    }
    findings.push(...unsatisfiedFlowRequirements({ specs }).map(({ flow, r, file }) =>
        finding('AIA-W001', `${flow}/${r.id}`, `no component requirement satisfies ${flow}/${r.id}`, file)))
    return findings
}

/** Flow requirements no component requirement satisfies. */
export function unsatisfiedFlowRequirements({ specs }) {
    const satisfied = new Set([...specs.components.values()].flatMap((s) => s.requirements.flatMap((r) => r.satisfies)))
    const result = []
    for (const [flow, s] of specs.flows) for (const r of s.requirements) if (!satisfied.has(`${flow}/${r.id}`)) result.push({ flow, r, file: s.file })
    return result
}

export function checkDisciplines({ doc, config }) {
    if (!config) return []
    const roster = new Set(Object.keys(config.roles?.disciplines ?? {}))
    const findings = []
    for (const e of [...(doc.nodes ?? []), ...(doc.relationships ?? []), ...(doc.flows ?? [])]) {
        for (const label of e.metadata?.labels ?? []) {
            const m = /^discipline::(.+)$/.exec(label)
            if (m && !roster.has(m[1])) findings.push(finding('AIA-E011', [e['unique-id'], m[1]], `'${e['unique-id']}' carries discipline '${m[1]}', which is not on the roster`))
        }
    }
    return findings
}

/** The elements a view selects (ADR-13): by ids, labels or node types, plus neighbours to the given depth. */
export function selectView(doc, view) {
    const sel = view.select ?? {}
    const nodes = doc.nodes ?? []
    const picked = new Set()
    for (const n of nodes) {
        if ((sel.ids ?? []).includes(n['unique-id'])) picked.add(n['unique-id'])
        if ((sel.labels ?? []).some((l) => (n.metadata?.labels ?? []).includes(l))) picked.add(n['unique-id'])
        if ((sel['node-types'] ?? []).includes(n['node-type'])) picked.add(n['unique-id'])
    }
    return picked
}

export function checkViews({ doc, views, root }) {
    const ids = elementIds(doc)
    const findings = []
    for (const v of views) {
        for (const id of v.select?.ids ?? []) {
            if (!ids.has(id)) findings.push(finding('AIA-E013', [v.name, id], `view '${v.name}' names '${id}', which does not exist`, v.file))
        }
        if (selectView(doc, v).size === 0) findings.push(finding('AIA-W003', v.name, `view '${v.name}' selects nothing`, v.file))
    }
    const viewNames = new Set(views.map((v) => v.name))
    const sources = []
    const arc = join(root, 'src', 'architecture')
    if (existsSync(arc)) for (const f of readdirSync(arc).filter((f) => f.endsWith('.md'))) sources.push(`src/architecture/${f}`)
    for (const kind of ['components', 'flows']) {
        const dir = join(root, 'drafted', 'specs', kind)
        if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith('.md'))) sources.push(`drafted/specs/${kind}/${f}`)
    }
    const known = new Set(SECTIONS.flatMap((s) => s.blocks))
    for (const file of sources.sort()) {
        for (const d of directives(readFileSync(join(root, file), 'utf8'))) {
            if (d.name === 'view') {
                if (!viewNames.has(d.arg)) findings.push(finding('AIA-E012', [file, `view ${d.arg}`], `line ${d.line}: no view '${d.arg}' in drafted/views/`, file))
            } else if (!known.has(d.name)) {
                findings.push(finding('AIA-E012', [file, d.name], `line ${d.line}: unknown directive aia:${d.name}`, file))
            }
        }
    }
    return findings
}

export function checkNarrative({ root }) {
    const findings = []
    for (const s of SECTIONS.filter(needsNarrative)) {
        const file = narrativeFile(s)
        const full = join(root, file)
        const text = existsSync(full) ? readFileSync(full, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^#.*$/gm, '').trim() : ''
        if (!text) findings.push(finding('AIA-W004', file, `§${s.n} ${s.title}: ${existsSync(full) ? 'the narrative is empty' : 'no narrative file'}`, file))
    }
    return findings
}

/** Checks that need to know what changed: the files changed against the base, the base's model, the branch. */
export function checkChanges(instance, change) {
    if (!change) return []
    const findings = []
    const { changed, branch, baseDoc } = change
    if (!branch?.startsWith('integration/')) {
        for (const f of changed) if (f.startsWith('generated/')) findings.push(finding('AIA-E002', f, `outputs are written only by the build on integration/* branches`, f))
    }
    if (baseDoc) {
        findings.push(...unreadyBoundaries(instance, baseDoc))
        const structural = structuralChanges(baseDoc, instance.doc)
        const adrAdded = [...changed].some((f) => /^docs\/adr\/\d{4}-.+\.md$/.test(f))
        if (structural.length && !adrAdded) {
            const hint = branch?.startsWith('aia/fix-') ? '; a fix may not change structure, so open an issue and take the full workflow' : ''
            for (const s of structural) findings.push(finding('AIA-E003', s.id, `${s.what} without an ADR in this change${hint}`))
        }
    }
    return findings
}

/**
 * AIA-W010 (ADR-98): a relationship at a component's boundary that this change introduces or changes, and that lacks
 * what hand-off readiness criterion 5 will ask for. Only the relationships the change touches, so it does not repeat.
 */
export function unreadyBoundaries(instance, baseDoc) {
    const { doc, classification } = instance
    const before = new Map((baseDoc.relationships ?? []).map((r) => [r['unique-id'], stringify(r)]))
    const byRel = new Map()
    for (const [id, kind] of classification.kind) {
        if (kind !== 'component') continue
        for (const rel of boundaryRelationships(doc, classification, id).filter((r) => r['relationship-type']?.connects)) {
            if (before.get(rel['unique-id']) === stringify(rel)) continue
            byRel.set(rel['unique-id'], { rel, components: [...(byRel.get(rel['unique-id'])?.components ?? []), id] })
        }
    }
    const findings = []
    for (const [rid, { rel, components }] of byRel) {
        const contract = externalEnd(rel, classification) ? 'a metadata.specification or metadata.realization' : 'a metadata.specification reference'
        const missing = [!rel.protocol && 'a protocol', !hasContract(rel, classification) && contract].filter(Boolean)
        if (!missing.length) continue
        findings.push(finding('AIA-W010', rid, `boundary relationship '${rid}' of ${components.map((c) => `'${c}'`).join(' and ')} lacks ${missing.join(' and ')}; hand-off will require ${missing.length === 1 ? 'it' : 'them'}`))
    }
    return findings
}

const STRUCTURE = { nodes: ['node-type', 'interfaces'], relationships: ['relationship-type'], flows: ['transitions'] }

/** Structural differences: elements added or removed, node types, interfaces, relationship ends, flow transitions. */
export function structuralChanges(before, after) {
    const result = []
    for (const kind of Object.keys(STRUCTURE)) {
        const a = new Map((before[kind] ?? []).map((e) => [e['unique-id'], e]))
        const b = new Map((after[kind] ?? []).map((e) => [e['unique-id'], e]))
        for (const id of b.keys()) if (!a.has(id)) result.push({ id, what: `'${id}' is added` })
        for (const id of a.keys()) if (!b.has(id)) result.push({ id, what: `'${id}' is removed` })
        for (const [id, e] of b) {
            if (!a.has(id)) continue
            for (const key of STRUCTURE[kind]) {
                if (JSON.stringify(a.get(id)[key] ?? null) !== JSON.stringify(e[key] ?? null)) result.push({ id, what: `'${id}' changes its ${key}` })
            }
        }
    }
    return result
}

/** ADR-12 readiness, for the elements a hand-off hands off. GitHub-only criteria (open issues, logins) are not here. */
export function checkReadiness(instance, ids) {
    const { specs, doc, classification, deferrals, config } = instance
    const findings = []
    const fail = (id, n, msg, file, about) => findings.push(finding('AIA-E014', [id, `criterion-${n}`, about], msg, file))
    const flowIds = new Set((doc.flows ?? []).map((f) => f['unique-id']))
    const unsatisfied = unsatisfiedFlowRequirements(instance)
    const defaults = config?.runtime_defaults ?? {}
    for (const id of ids) {
        const kind = flowIds.has(id) ? 'flows' : 'components'
        const s = specs[kind].get(id)
        if (!s) {
            fail(id, 1, `'${id}' has no spec source`)
            continue
        }
        if (!s.stories.length) fail(id, 1, `'${id}' has no user story`, s.file)
        if (!s.requirements.length) fail(id, 1, `'${id}' has no requirement`, s.file)
        for (const r of s.requirements) if (!r.success) fail(id, 1, `${id}/${r.id} has no success criterion`, s.file, r.id)
        for (const u of unsatisfied) {
            if (kind === 'flows' ? u.flow === id : flowsTouching(doc, classification, id).includes(u.flow)) {
                fail(id, 2, `no component requirement satisfies ${u.flow}/${u.r.id}`, u.file, `${u.flow}/${u.r.id}`)
            }
        }
        for (const d of deferrals ?? []) {
            if (String(d.finding ?? '').split(' ').slice(1).some((x) => x === id || x.startsWith(`${id}/`))) fail(id, 4, `deferral '${d.finding}' concerns '${id}'`, 'src/deferrals.yml', d.finding)
        }
        if (kind === 'components') {
            // Interfaces at the boundary are connections between systems; people using a front end are not interfaces.
            for (const rel of boundaryRelationships(doc, classification, id).filter((r) => r['relationship-type']?.connects)) {
                const rid = rel['unique-id']
                if (!rel.protocol) fail(id, 5, `boundary relationship '${rid}' has no protocol`, undefined, rid)
                if (!hasContract(rel, classification)) fail(id, 5, `boundary relationship '${rid}' has no metadata.specification reference${externalEnd(rel, classification) ? ', nor a metadata.realization of its external end' : ''}`, undefined, rid)
                else if (rel.metadata?.specification && specificationProblem(instance.root, rel.metadata.specification)) fail(id, 5, `boundary relationship '${rid}': its specification does not resolve to a Contract Proposal`, undefined, rid)
            }
        }
        const owners = s.data.owners ?? {}
        if (!owners.engineering) fail(id, 6, `'${id}' has no engineer`, s.file)
        if (kind === 'components') {
            for (const field of ['ops_team', 'ops_head', 'hotline']) {
                if (!(owners.runtime?.[field] ?? defaults[field])) fail(id, 6, `'${id}' has no runtime contact ${field}, and aia.json gives no default`, s.file, field)
            }
        } else {
            for (const c of componentsInFlow(doc, classification, id)) {
                const cs = specs.components.get(c)
                if (!ids.includes(c) && !cs?.data.handed_off) fail(id, 7, `flow '${id}' touches component '${c}', which is neither handed off nor in this hand-off`, undefined, c)
            }
        }
    }
    return findings
}

function nodesOfTransition(doc, relId) {
    const rel = (doc.relationships ?? []).find((r) => r['unique-id'] === relId)
    if (!rel) return []
    const t = rel['relationship-type'] ?? {}
    if (t.connects) return [t.connects.source?.node, t.connects.destination?.node]
    if (t.interacts) return [t.interacts.actor, ...(t.interacts.nodes ?? [])]
    return []
}

function componentsInFlow(doc, classification, flowId) {
    const flow = (doc.flows ?? []).find((f) => f['unique-id'] === flowId)
    const comps = new Set()
    for (const t of flow?.transitions ?? []) {
        for (const n of nodesOfTransition(doc, t['relationship-unique-id'])) {
            if (classification.kind.get(n) === 'component') comps.add(n)
            for (const c of classification.componentOf.get(n) ?? []) comps.add(c)
        }
    }
    return [...comps].sort()
}

function flowsTouching(doc, classification, componentId) {
    return (doc.flows ?? []).filter((f) => componentsInFlow(doc, classification, f['unique-id']).includes(componentId)).map((f) => f['unique-id'])
}

export function checkVersion({ config }, latestTag) {
    if (!config || !latestTag || !/^\d+\.\d+$/.test(config.version ?? '')) return []
    const m = /^v?(\d+)\.(\d+)\.\d+$/.exec(latestTag)
    if (!m) return []
    const [maj, min] = config.version.split('.').map(Number)
    const [tmaj, tmin] = [Number(m[1]), Number(m[2])]
    if (maj < tmaj || (maj === tmaj && min < tmin)) {
        return [finding('AIA-E010', config.version, `version ${config.version} is lower than the latest release ${latestTag}`, 'aia.json')]
    }
    return []
}

/** AIA-E018 and AIA-W013 (ADR-161): specification references resolve to Contract Proposals, and proposals parse. */
export function checkContracts(instance) {
    const { root, doc } = instance
    const findings = []
    for (const rel of doc.relationships ?? []) {
        const id = rel['unique-id']
        const file = `drafted/model/relationships/${id}.json`
        const spec = rel.metadata?.specification
        if (spec !== undefined) {
            const problem = specificationProblem(root, spec)
            if (problem) findings.push(finding('AIA-E018', `${id} specification`, `relationship '${id}': metadata.specification '${spec}' ${problem}`, file))
        }
        const real = rel.metadata?.realization
        if (real !== undefined && !(typeof real === 'string' && /^https:\/\/\S+$/.test(real))) {
            findings.push(finding('AIA-E018', `${id} realization`, `relationship '${id}': metadata.realization '${real}' is not an https:// URL`, file))
        }
    }
    for (const path of proposalFiles(root)) {
        const problem = proposalProblem(root, path)
        if (problem) findings.push(finding('AIA-W013', path, `${path} ${problem}`, path))
    }
    return findings
}

export const STATIC_CHECKS = [checkAssembly, checkConfig, checkComponents, checkLabels, checkAdrReferences, checkSpecs, checkDisciplines, checkViews, checkNarrative, checkContracts]
