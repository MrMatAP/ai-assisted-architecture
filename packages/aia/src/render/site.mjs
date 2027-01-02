// The rendered outputs (ADR-8): index.md, the twelve Arc42 sections (ADR-13), the rendered engineering specs (ADR-6),
// the diagrams and the assembled model, as a map of output path to content. Pure: reads only files in the instance.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import { SECTIONS, narrativeFile, needsNarrative, outputFile, sectionName } from '../arc42.mjs'
import { splitFrontMatter } from '../frontmatter.mjs'
import { stringify } from '../json.mjs'
import { contractRows, providerOf } from '../contracts.mjs'
import { boundaryRelationships } from '../structure.mjs'
import { selectView } from '../verify/checks.mjs'
import { renderDiagram, toPng } from './diagram.mjs'

const ILLUSTRATION = /\.(svg|png|jpe?g|gif|drawio)$/i
const cell = (v) =>
    String(v ?? '')
        .replace(/\|/g, '\\|')
        .replace(/\s*\n\s*/g, ' ')
        .trim()
const table = (head, rows) =>
    rows.length ? [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n') : null
const posix = (p) => p.split('\\').join('/')
const byId = (a, b) => (a['unique-id'] < b['unique-id'] ? -1 : a['unique-id'] > b['unique-id'] ? 1 : 0)
const adrNumber = (id) => Number(/^ADR-(\d+)$/.exec(id)?.[1] ?? NaN)

/** The H1 of a Markdown text, if it has one. */
function heading(text) {
    return /^#\s+(.+)$/m.exec(text)?.[1].trim() ?? null
}

/** A narrative without comments or whitespace is empty. */
const isEmpty = (text) => !text.replace(/<!--[\s\S]*?-->/g, '').trim()

/** Caption every embedded illustration (ADR-13). */
function captionIllustrations(text) {
    return text.replace(/^(\s*!\[[^\]]*\]\((?:\.\/)?assets\/[^)]+\))\s*$/gm, '$1\n\n*Illustration, not generated from the model*')
}

/**
 * Render every output of an instance.
 * @param {object} instance from loadInstance
 * @param {{version: string, preview: boolean, out: string, brand: object}} options out is the output directory, for
 *   links back to the sources
 * @returns {Promise<{files: Map<string, string|Buffer>, warnings: string[]}>}
 */
export async function renderSite(instance, { version, preview, out, brand }) {
    const { root, doc, specs, adrs, views, deferrals, classification: cls } = instance
    const files = new Map()
    const warnings = []
    const nodes = [...(doc.nodes ?? [])].sort(byId)
    const rels = [...(doc.relationships ?? [])].sort(byId)
    const flows = [...(doc.flows ?? [])].sort(byId)
    const nodeById = new Map(nodes.map((n) => [n['unique-id'], n]))
    const relById = new Map(rels.map((r) => [r['unique-id'], r]))
    const nameOf = (id) => nodeById.get(id)?.name ?? id
    const components = nodes.filter((n) => cls.kind.get(n['unique-id']) === 'component')
    const stamp = preview ? `v${version} · PREVIEW` : `v${version}`
    const footer = `Generated from the model · ${stamp}`
    const banner = preview
        ? `> [!WARNING]\n> **PREVIEW ${version}.** Rendered locally from the working tree; not a release of the architecture.\n\n`
        : ''
    const pageFooter = `\n---\n\n*Architecture ${stamp}. Generated from the sources; do not edit.*\n`
    // Links from an output folder back to a source path in the instance. An output folder outside the instance links
    // as if it were generated, so the outputs never depend on where they were rendered.
    const inside = !relative(root, out).startsWith('..') && !isAbsolute(relative(root, out))
    const base = inside ? out : join(root, 'generated')
    const toSource = (fromDir, path) => posix(relative(join(base, fromDir), join(root, path)))

    // ADRs, with titles, status and the elements they name.
    const adrInfo = adrs.map((a) => {
        const text = readFileSync(join(root, a.file), 'utf8')
        const { body } = splitFrontMatter(text)
        return { ...a, id: a.data.id ?? a.file, title: heading(body) ?? a.file, supersededBy: [] }
    })
    for (const a of adrInfo) for (const s of a.data.supersedes ?? []) adrInfo.find((b) => b.id === s)?.supersededBy.push(a.id)
    adrInfo.sort((a, b) => adrNumber(a.id) - adrNumber(b.id) || (a.id < b.id ? -1 : 1))
    const adrNames = (a) => ['introduces', 'changes', 'removes', 'concerns'].flatMap((k) => a.data[k] ?? [])
    // ADR-161: one row per Contract Proposal, with its Contract Realization or a placeholder.
    const contractsTable = (fromDir, rels) =>
        table(
            ['Contract', 'Provider', 'Relationships', 'Realization'],
            contractRows(rels, cls).map((c) => [
                c.spec ? `[${c.spec.split('/').pop()}](${toSource(fromDir, c.spec.replace(/^\.\//, ''))})` : '*Published by the provider*',
                c.provider ? nameOf(c.provider) : providerOf(c.spec) ? nameOf(providerOf(c.spec)) : '*Unknown: not a Contract Proposal*',
                c.relationships.join(', '),
                c.realization ? `[${c.realization}](${c.realization})` : '*Not yet provided*'
            ])
        ) ?? '*No contracts in the model yet.*'
    const adrLink = (fromDir, a) => `[${a.id}](${toSource(fromDir, a.file)}): ${a.title}`
    const adrsFor = (ids) => adrInfo.filter((a) => adrNames(a).some((n) => ids.has(n)))

    // Diagrams.
    const diagram = async (name, options) => {
        const svg = await renderDiagram(doc, brand, { ...options, footer })
        files.set(`diagrams/${name}.svg`, svg)
        files.set(`diagrams/${name}.png`, toPng(svg, brand))
        return name
    }
    const image = (fromDir, name, alt) => {
        const up = posix(relative(join(out, fromDir), join(out, 'diagrams')))
        return `[![${alt}](${up}/${name}.svg)](${up}/${name}.png)`
    }
    await diagram('context', { kind: 'context' })
    await diagram('overview', { kind: 'overview' })
    const hasDeployment = rels.some((r) => r['relationship-type']?.['deployed-in'])
    if (hasDeployment) await diagram('deployment', { kind: 'deployment' })
    for (const f of flows) await diagram(`flow-${f['unique-id']}`, { kind: 'flow', id: f['unique-id'] })
    for (const c of components) await diagram(`element-${c['unique-id']}`, { kind: 'element', id: c['unique-id'] })
    const viewByName = new Map()
    for (const v of views) {
        if (!selectView(doc, v).size) continue
        viewByName.set(v.name, await diagram(`view-${v.name}`, { kind: 'view', id: v.name, view: v }))
    }

    // Places <!-- aia:view name --> in a narrative or spec.
    const placeViews = (fromDir, text) =>
        text.replace(/<!--\s*aia:view\s+([^\s>]+)\s*-->/g, (m, name) => {
            const v = views.find((x) => x.name === name)
            if (!viewByName.has(name)) {
                warnings.push(`view '${name}' does not exist or selects nothing`)
                return m
            }
            return image(fromDir, viewByName.get(name), v.title ?? name)
        })

    // Arc42 blocks.
    const stepsOf = (f) => [...(f.transitions ?? [])].sort((a, b) => a['sequence-number'] - b['sequence-number'])
    const ends = (relId) => {
        const t = relById.get(relId)?.['relationship-type'] ?? {}
        if (t.connects) return [t.connects.source?.node, t.connects.destination?.node]
        if (t.interacts) return [t.interacts.actor, (t.interacts.nodes ?? []).join(', ')]
        return [null, null]
    }
    const controlRows = (owner, controls) =>
        Object.entries(controls ?? {})
            .sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([name, c]) => [name, c.description, owner])
    const isOutside = (id) => ['external', 'actor'].includes(cls.kind.get(id))
    const blocks = {
        controls: () =>
            table(['Control', 'Description', 'Applies to'], controlRows('the whole architecture', doc.controls)) ?? '*No architecture-wide controls.*',
        'context-diagram': (dir) => image(dir, 'context', `${doc.name}: system context`),
        'partner-table': () => {
            const rows = []
            for (const r of rels) {
                const t = r['relationship-type'] ?? {}
                const pairs = t.connects
                    ? [[t.connects.source?.node, t.connects.destination?.node]]
                    : t.interacts
                      ? (t.interacts.nodes ?? []).map((n) => [t.interacts.actor, n])
                      : []
                for (const [s, d] of pairs) {
                    if (isOutside(s) === isOutside(d)) continue
                    const partner = isOutside(s) ? s : d
                    rows.push([nameOf(partner), isOutside(s) ? 'in' : 'out', r.description ?? '', r.protocol ?? '', nameOf(isOutside(s) ? d : s)])
                }
            }
            rows.sort((a, b) => (a[0] + a[4] < b[0] + b[4] ? -1 : 1))
            return table(['Partner', 'Direction', 'What', 'Protocol', 'Inside'], rows) ?? '*No relationships cross the boundary.*'
        },
        'adr-links': (dir, narrative) => {
            const named = [...new Set([...narrative.matchAll(/\bADR-\d+\b/g)].map((m) => m[0]))]
            const list = adrInfo.filter((a) => named.includes(a.id)).map((a) => `- ${adrLink(dir, a)}`)
            return list.length ? list.join('\n') : null
        },
        contracts: (dir) => `### Contracts\n\n${contractsTable(dir, doc.relationships ?? [])}`,
        'building-block-diagram': (dir) => image(dir, 'overview', `${doc.name}: building blocks`),
        'black-box-table': () =>
            table(
                ['Component', 'Responsibility', 'Parts', 'Spec'],
                components.map((c) => [
                    c.name ?? c['unique-id'],
                    c.description ?? '',
                    (cls.containers.get(c['unique-id']) ?? []).map(nameOf).sort().join(', '),
                    `[${c['unique-id']}](../specs/components/${c['unique-id']}.md)`
                ])
            ) ?? '*No components yet.*',
        flows: (dir) =>
            flows
                .map((f) => {
                    const steps = table(
                        ['#', 'Step', 'From', 'To'],
                        stepsOf(f).map((t) => [t['sequence-number'], t.description ?? '', ...ends(t['relationship-unique-id']).map(nameOf)])
                    )
                    return [`### ${f.name ?? f['unique-id']}`, f.description ?? '', image(dir, `flow-${f['unique-id']}`, f.name ?? f['unique-id']), steps, `Spec: [${f['unique-id']}](../specs/flows/${f['unique-id']}.md)`]
                        .filter(Boolean)
                        .join('\n\n')
                })
                .join('\n\n') || '*No flows yet.*',
        'deployment-diagram': (dir) => (hasDeployment ? image(dir, 'deployment', `${doc.name}: deployment`) : '*The model has no deployment relationships yet.*'),
        'deployment-table': () => {
            const rows = []
            for (const r of rels) {
                const d = r['relationship-type']?.['deployed-in']
                if (d) for (const n of d.nodes ?? []) rows.push([nameOf(n), nameOf(d.container)])
            }
            rows.sort((a, b) => (a[0] < b[0] ? -1 : 1))
            return table(['Element', 'Deployed in'], rows)
        },
        'crosscutting-table': () => {
            const rows = []
            for (const n of nodes) {
                const id = n['unique-id']
                for (const [name, c] of Object.entries(n.controls ?? {}).sort()) rows.push([nameOf(id), 'control', name, c.description ?? ''])
                for (const l of (n.metadata?.labels ?? []).filter((l) => l.startsWith('discipline::')).sort()) rows.push([nameOf(id), 'discipline', l.slice(12), ''])
            }
            return table(['Element', 'Kind', 'Name', 'Description'], rows) ?? '*No controls or discipline labels on elements.*'
        },
        'adr-index': (dir) =>
            table(
                ['ADR', 'Title', 'Date', 'Status'],
                adrInfo.map((a) => [
                    `[${a.id}](${toSource(dir, a.file)})`,
                    a.title,
                    a.data.date instanceof Date ? a.data.date.toISOString().slice(0, 10) : (a.data.date ?? ''),
                    a.supersededBy.length ? `Superseded by ${a.supersededBy.join(', ')}` : 'Accepted'
                ])
            ) ?? '*No decisions yet.*',
        'quality-scenarios': () => {
            const rows = []
            for (const [id, s] of specs.flows) for (const r of s.requirements) if (r.success) rows.push([`${id}/${r.id}`, r.text, r.success])
            return table(['Requirement', 'Scenario', 'Measure'], rows) ?? '*No flow budgets yet.*'
        },
        deferrals: () =>
            table(
                ['Finding', 'Issue', 'Reason'],
                (deferrals ?? []).map((d) => [`\`${d.finding}\``, d.issue ? `#${String(d.issue).replace(/^#/, '')}` : '', d.reason ?? ''])
            ) ?? '*No open deferrals.*',
        glossary: () => {
            const file = join(root, 'GLOSSARY.md')
            if (!existsSync(file)) return '*No glossary yet.*'
            return readFileSync(file, 'utf8')
                .replace(/^#\s+.*\n+/, '')
                .replace(/^(#+)\s/gm, '#$1 ')
                .trim()
        }
    }

    // Arc42 sections.
    for (const s of SECTIONS) {
        const file = join(root, narrativeFile(s))
        const narrative = existsSync(file) ? readFileSync(file, 'utf8') : ''
        const dir = 'architecture'
        const placed = new Set()
        let body = placeViews(
            dir,
            captionIllustrations(narrative).replace(/<!--\s*aia:([a-z0-9-]+)\s*-->/g, (m, name) => {
                if (!s.blocks.includes(name)) return m
                if (placed.has(name)) return ''
                placed.add(name)
                return blocks[name](dir, narrative) ?? ''
            })
        ).trim()
        // A generated-led section without narrative is its blocks alone (ADR-106).
        if (isEmpty(narrative)) {
            if (needsNarrative(s)) {
                warnings.push(`${narrativeFile(s)} is missing or empty`)
                body = '> **Not yet written.**'
            } else body = ''
        }
        const generated = s.blocks.filter((b) => !placed.has(b)).map((b) => blocks[b](dir, narrative)).filter(Boolean)
        const nav = [s.n > 1 ? `[← ${SECTIONS[s.n - 2].title}](${sectionName(SECTIONS[s.n - 2])})` : null, '[Contents](../index.md)', s.n < 12 ? `[${SECTIONS[s.n].title} →](${sectionName(SECTIONS[s.n])})` : null].filter(Boolean).join(' · ')
        files.set(outputFile(s), `${banner}# ${s.n}. ${s.title}\n\n${[body, ...generated].filter(Boolean).join('\n\n')}\n\n${nav}\n${pageFooter}`)
    }

    // Rendered specs.
    const sourceBody = (spec) => splitFrontMatter(readFileSync(join(root, spec.file), 'utf8')).body.trim()
    const owners = (spec) => {
        const o = spec.data.owners ?? {}
        const rt = o.runtime ?? {}
        const def = instance.config?.runtime_defaults ?? {}
        return table(
            ['Role', 'Owner'],
            [
                ['Engineering', o.engineering ? `@${o.engineering}` : '*not yet assigned*'],
                ['Operations team', rt.ops_team ?? def.ops_team ?? '*not yet assigned*'],
                ['Head of operations', rt.ops_head ?? def.ops_head ?? '*not yet assigned*'],
                ['Hotline', rt.hotline ?? def.hotline ?? '*not yet assigned*']
            ]
        )
    }
    const specPage = (kind, id, parts) => {
        const dir = `specs/${kind}`
        const spec = specs[kind].get(id)
        const src = spec ? `Source: [${spec.file}](${toSource(dir, spec.file)})` : '> **No spec source yet.**'
        return `${banner}${parts.filter(Boolean).join('\n\n')}\n\n${src} · [Contents](../../index.md)\n${pageFooter}`
    }
    const satisfiersOf = (ref) => {
        const found = []
        for (const [cid, s] of specs.components) for (const r of s.requirements) if (r.satisfies.includes(ref)) found.push(`${cid}/${r.id}`)
        return found.sort()
    }
    const adrList = (dir, ids) => adrsFor(ids).map((a) => `- ${adrLink(dir, a)}`).join('\n') || '*None yet.*'
    for (const c of components) {
        const id = c['unique-id']
        const dir = 'specs/components'
        const spec = specs.components.get(id)
        const inside = new Set([id, ...(cls.containers.get(id) ?? [])])
        const myFlows = flows.filter((f) => (f.transitions ?? []).some((t) => ends(t['relationship-unique-id']).some((n) => inside.has(n))))
        const flowLines = myFlows.map((f) => {
            const mine = stepsOf(f)
                .filter((t) => ends(t['relationship-unique-id']).some((n) => inside.has(n)))
                .map((t) => t['sequence-number'])
            const fallsToMe = (specs.flows.get(f['unique-id'])?.requirements ?? [])
                .map((r) => `${f['unique-id']}/${r.id}`)
                .filter((ref) => satisfiersOf(ref).some((s) => s.startsWith(`${id}/`)))
            return `- [${f.name ?? f['unique-id']}](../flows/${f['unique-id']}.md): steps ${mine.join(', ')}${fallsToMe.length ? `; satisfies ${fallsToMe.join(', ')}` : ''}`
        })
        const interfaces = [...inside]
            .flatMap((n) => (nodeById.get(n)?.interfaces ?? []).map((i) => [nameOf(n), i['unique-id'], Object.entries(i).filter(([k]) => k !== 'unique-id').map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(', ')]))
        const boundary = boundaryRelationships(doc, cls, id).map((r) => {
            const [s, d] = ends(r['unique-id'])
            return [r.description ?? r['unique-id'], nameOf(s), nameOf(d), r.protocol ?? '']
        })
        const tags = [...inside].flatMap((n) => [
            ...Object.entries(nodeById.get(n)?.controls ?? {}).map(([k, v]) => [nameOf(n), 'control', k, v.description ?? '']),
            ...(nodeById.get(n)?.metadata?.labels ?? []).filter((l) => l.startsWith('discipline::')).map((l) => [nameOf(n), 'discipline', l.slice(12), ''])
        ])
        files.set(
            `${dir}/${id}.md`,
            specPage('components', id, [
                `# ${c.name ?? id}`,
                c.description,
                image(dir, `element-${id}`, c.name ?? id),
                spec ? placeViews(dir, sourceBody(spec)) : null,
                '## Flows',
                flowLines.join('\n') || '*Takes part in no flow yet.*',
                '## Interfaces',
                table(['Element', 'Interface', 'Details'], interfaces) ?? '*No interfaces in the model.*',
                '## Boundary relationships',
                table(['Relationship', 'From', 'To', 'Protocol'], boundary) ?? '*None.*',
                '## Contracts',
                contractsTable(dir, boundaryRelationships(doc, cls, id)),
                '## Controls and disciplines',
                table(['Element', 'Kind', 'Name', 'Description'], tags) ?? '*None.*',
                '## Decisions',
                adrList(dir, inside),
                '## Owners',
                spec ? owners(spec) : '*No spec source yet.*'
            ])
        )
    }
    for (const f of flows) {
        const id = f['unique-id']
        const dir = 'specs/flows'
        const spec = specs.flows.get(id)
        const steps = stepsOf(f)
        const participants = new Set()
        for (const t of steps)
            for (const n of ends(t['relationship-unique-id'])) {
                if (cls.kind.get(n) === 'component') participants.add(n)
                for (const c of cls.componentOf.get(n) ?? []) participants.add(c)
            }
        const reqs = (spec?.requirements ?? []).map((r) => [`${r.id}`, r.text, satisfiersOf(`${id}/${r.id}`).map((s) => `[${s}](../components/${s.split('/')[0]}.md)`).join(', ') || '*not yet satisfied*'])
        files.set(
            `${dir}/${id}.md`,
            specPage('flows', id, [
                `# Flow: ${f.name ?? id}`,
                f.description,
                image(dir, `flow-${id}`, f.name ?? id),
                table(
                    ['#', 'Step', 'From', 'To', 'Protocol'],
                    steps.map((t) => [t['sequence-number'], t.description ?? '', ...ends(t['relationship-unique-id']).map(nameOf), relById.get(t['relationship-unique-id'])?.protocol ?? ''])
                ),
                spec ? placeViews(dir, sourceBody(spec)) : null,
                '## Participating components',
                [...participants].sort().map((p) => `- [${nameOf(p)}](../components/${p}.md)`).join('\n') || '*None.*',
                '## Requirements and what satisfies them',
                table(['Requirement', 'Text', 'Satisfied by'], reqs) ?? '*No requirements yet.*',
                '## Decisions',
                adrList(dir, new Set([id])),
                '## Owners',
                spec ? owners(spec) : '*No spec source yet.*'
            ])
        )
    }

    // Illustrations, copied unchanged.
    const assets = join(root, 'src', 'architecture', 'assets')
    if (existsSync(assets)) for (const f of readdirSync(assets).filter((f) => ILLUSTRATION.test(f)).sort()) files.set(`architecture/assets/${f}`, readFileSync(join(assets, f)))

    // The assembled model.
    files.set('calm/architecture.json', stringify(doc))

    // index.md.
    const contents = SECTIONS.map((s) => `${s.n}. [${s.title}](${outputFile(s)})`).join('\n')
    const specLinks = [
        ...components.map((c) => `- Component [${c.name ?? c['unique-id']}](specs/components/${c['unique-id']}.md)`),
        ...flows.map((f) => `- Flow [${f.name ?? f['unique-id']}](specs/flows/${f['unique-id']}.md)`)
    ].join('\n')
    const viewLinks = [...viewByName].map(([name, d]) => `- [${views.find((v) => v.name === name).title ?? name}](diagrams/${d}.svg)`).join('\n')
    files.set(
        'index.md',
        `${banner}# ${doc.name ?? 'Architecture'}\n\n${doc.description ?? ''}\n\n**Version ${stamp}**\n\n` +
            `${image('.', 'context', 'System context')}\n\n## Contents\n\n${contents}\n\n## Engineering specs\n\n${specLinks || '*None yet.*'}\n\n` +
            `## Diagrams\n\n- [System context](diagrams/context.svg) ([PNG](diagrams/context.png))\n- [Building blocks](diagrams/overview.svg) ([PNG](diagrams/overview.png))\n` +
            `${viewLinks ? `${viewLinks}\n` : ''}\n## Model\n\n[The assembled CALM model](calm/architecture.json)\n${pageFooter}`
    )
    return { files, warnings }
}
