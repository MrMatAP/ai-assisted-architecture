// Branded diagrams of the model (ADR-13): CALM -> ELK layered layout -> SVG, and SVG -> PNG with the brand's fonts.
// Ported from the branded-diagram prototype (tag prototype/branded-diagrams).
//
// Kinds:
//   context            the system as one box, with the people and external systems around it (headline 1)
//   overview           the components and their parts (headline 2)
//   flow <id>          the overview with everything outside the flow dimmed, numbered steps and a step list
//   view <view>        the elements a view selects, with their neighbours to the view's depth
//   element <id>       the overview with one component or node and its neighbours emphasised, for specs
//   deployment         the nodes grouped by what they are deployed in (deployed-in relationships)
// Headline diagrams fill a fixed canvas (brand.canvas); the others take the size of their content.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Resvg } from '@resvg/resvg-js'
import { classify } from '../structure.mjs'

const require = createRequire(import.meta.url)
const ELK = require('elkjs/lib/elk.bundled.js')

const CANVAS = { '16:9': [1600, 900], A4: [1587, 1123] }
const HEADLINE = new Set(['context', 'overview'])
export const KINDS = ['context', 'overview', 'flow', 'view', 'element', 'deployment']
const SYSTEM = '__system__'
const PAD = 12
const ICON = 22
const H = 56

const byId = (a, b) => (a['unique-id'] < b['unique-id'] ? -1 : a['unique-id'] > b['unique-id'] ? 1 : 0)
const f = (x) => (Math.round(x * 100) / 100).toString()
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function svgInner(file) {
    return readFileSync(file, 'utf8')
        .replace(/^[\s\S]*?<svg[^>]*>/, '')
        .replace(/<\/svg>\s*$/, '')
        .trim()
}
const viewBox = (file) => /viewBox="([^"]+)"/.exec(readFileSync(file, 'utf8'))?.[1] ?? '0 0 24 24'

/** The elements a view selects (ADR-13). */
export function viewSelection(doc, view) {
    const sel = view.select ?? {}
    return new Set(
        (doc.nodes ?? [])
            .filter(
                (n) =>
                    (sel.ids ?? []).includes(n['unique-id']) ||
                    (sel.labels ?? []).some((l) => (n.metadata?.labels ?? []).includes(l)) ||
                    (sel['node-types'] ?? []).includes(n['node-type'])
            )
            .map((n) => n['unique-id'])
    )
}

/**
 * Render one diagram.
 * @param {object} doc the assembled CALM architecture
 * @param {object} brand from loadBrand
 * @param {{kind: string, id?: string, view?: object, direction?: string, canvas?: string, footer?: string}} options
 * @returns {Promise<string>} the SVG text
 */
export async function renderDiagram(doc, brand, options) {
    const { kind } = options
    const F = brand.font
    const C = brand.colours
    const S = brand.spacing
    const fontR = brand.fonts.regular
    const fontB = brand.fonts.bold
    const tw = (font, s, size) => font.getAdvanceWidth(String(s), size)
    const direction = options.direction ?? brand.directions?.[kind] ?? (HEADLINE.has(kind) && kind === 'context' ? 'RIGHT' : 'DOWN')
    const canvas = options.canvas ?? (HEADLINE.has(kind) ? brand.canvas : 'auto')

    const nodes = [...(doc.nodes ?? [])].sort(byId)
    const rels = [...(doc.relationships ?? [])].sort(byId)
    const flows = [...(doc.flows ?? [])].sort(byId)
    const nodeById = Object.fromEntries(nodes.map((n) => [n['unique-id'], n]))
    const cls = classify(doc)
    const isExternal = (id) => cls.kind.get(id) === 'external'
    const parentOf = {}
    const grouping = kind === 'deployment' ? 'deployed-in' : 'composed-of'
    for (const r of rels) {
        const co = r['relationship-type']?.[grouping]
        if (co) for (const c of co.nodes ?? []) parentOf[c] = co.container
    }
    const isContainer = (id) => Object.values(parentOf).includes(id)

    let edges = []
    for (const r of rels) {
        const t = r['relationship-type'] ?? {}
        const base = { id: r['unique-id'], label: r.description ?? '', proto: r.protocol ?? '' }
        if (t.connects) edges.push({ ...base, s: t.connects.source?.node, d: t.connects.destination?.node })
        if (t.interacts) for (const n of t.interacts.nodes ?? []) edges.push({ ...base, s: t.interacts.actor, d: n, proto: '' })
    }

    // What the diagram shows.
    let visible = nodes.map((n) => n['unique-id'])
    let title = doc.name ?? ''
    let subtitle = ''
    const emphasis = new Set()
    const steps = new Map()
    let selection = null
    let showParent = (id) => parentOf[id]
    let systemBox = false

    if (kind === 'context') {
        systemBox = true
        subtitle = 'System context: who and what the system interacts with'
        const inside = (id) => !nodeById[id] || (!isExternal(id) && nodeById[id]['node-type'] !== 'actor')
        visible = visible.filter((id) => !inside(id))
        const merged = new Map()
        for (const e of edges) {
            const s = inside(e.s) ? SYSTEM : e.s
            const d = inside(e.d) ? SYSTEM : e.d
            if (s === d) continue
            const k = `${s}->${d}`
            if (!merged.has(k)) merged.set(k, { id: k, s, d, label: e.label, proto: e.proto })
            else if (e.label && !merged.get(k).label.split(' · ').includes(e.label)) merged.get(k).label += ` · ${e.label}`
        }
        edges = [...merged.values()]
        showParent = () => undefined
    } else if (kind === 'overview') {
        subtitle = 'Building blocks: the components of the system and their parts'
    } else if (kind === 'flow') {
        const fl = flows.find((x) => x['unique-id'] === options.id)
        if (!fl) throw new Error(`no flow '${options.id}'`)
        title = `Flow: ${fl.name ?? fl['unique-id']}`
        subtitle = fl.description ?? ''
        for (const t of fl.transitions ?? []) {
            steps.set(t['relationship-unique-id'], { seq: t['sequence-number'], text: t.description ?? '' })
            for (const e of edges.filter((x) => x.id === t['relationship-unique-id'])) {
                emphasis.add(e.s)
                emphasis.add(e.d)
            }
        }
    } else if (kind === 'view') {
        const v = options.view ?? {}
        title = v.title ?? options.id ?? 'View'
        subtitle = v.subtitle ?? ''
        selection = viewSelection(doc, v)
        const keep = new Set(selection)
        for (let i = 0; i < (v.depth ?? (v.neighbours ? 1 : 0)); i++) {
            for (const e of edges) {
                if (keep.has(e.s)) keep.add(e.d)
                if (keep.has(e.d)) keep.add(e.s)
            }
        }
        for (const id of [...keep]) for (let p = parentOf[id]; p; p = parentOf[p]) keep.add(p)
        visible = visible.filter((id) => keep.has(id))
        edges = edges.filter((e) => keep.has(e.s) && keep.has(e.d) && (selection.has(e.s) || selection.has(e.d)))
        for (const id of keep) if (!isContainer(id)) emphasis.add(id)
    } else if (kind === 'deployment') {
        subtitle = 'Deployment: where the parts of the system run'
        const deployed = new Set(Object.entries(parentOf).flat())
        visible = visible.filter((id) => deployed.has(id))
    } else if (kind === 'element') {
        const id = options.id
        if (!nodeById[id]) throw new Error(`no node '${id}'`)
        title = nodeById[id].name ?? id
        subtitle = 'Where it sits in the architecture'
        const own = new Set([id, ...Object.keys(parentOf).filter((c) => parentOf[c] === id)])
        selection = own
        for (const e of edges) {
            if (own.has(e.s) || own.has(e.d)) {
                emphasis.add(e.s)
                emphasis.add(e.d)
            }
        }
        for (const x of own) emphasis.add(x)
    } else {
        throw new Error(`unknown diagram kind '${kind}'`)
    }
    const vis = new Set(visible)
    edges = edges.filter((e) => (vis.has(e.s) || e.s === SYSTEM) && (vis.has(e.d) || e.d === SYSTEM))

    // Sizes from the brand font.
    const styleOf = (id) => {
        const n = nodeById[id]
        return isExternal(id) ? { ...brand.nodeTypes.system, ...brand.external } : (brand.nodeTypes[n['node-type']] ?? brand.nodeTypes.system)
    }
    const typeLabel = (id) => styleOf(id).label
    const leafSize = (name, sub) => ({
        width: Math.ceil(PAD + ICON + 10 + Math.max(tw(fontB, name, F.nodeTitleSize), tw(fontR, sub, F.textSize)) + PAD),
        height: H
    })
    const elkLeaf = (id) =>
        id === SYSTEM
            ? { id, width: Math.ceil(Math.max(220, tw(fontB, title, F.nodeTitleSize + 4) + 2 * PAD + ICON + 10)), height: 84 }
            : { id, ...leafSize(nodeById[id].name ?? id, typeLabel(id)) }
    const elkNode = (id) => {
        const kids = visible.filter((c) => showParent(c) === id)
        if (!kids.length) return elkLeaf(id)
        const name = nodeById[id].name ?? id
        return {
            id,
            layoutOptions: { 'elk.padding': '[top=38,left=16,bottom=16,right=16]' },
            labels: [{ text: name, width: tw(fontB, name, F.nodeTitleSize), height: 16 }],
            children: kids.map(elkNode)
        }
    }
    const labelText = (e) => (steps.has(e.id) ? '' : e.proto ? `${e.label} [${e.proto}]` : e.label)
    const edgeKey = (e) => `${e.id}|${e.s}|${e.d}`
    const graph = {
        id: 'root',
        layoutOptions: {
            'elk.algorithm': 'layered',
            'elk.direction': direction,
            'elk.edgeRouting': 'ORTHOGONAL',
            'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
            'elk.randomSeed': '1',
            'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
            'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
            'elk.layered.mergeEdges': 'false',
            'elk.spacing.nodeNode': String(S.node),
            'elk.layered.spacing.nodeNodeBetweenLayers': String(S.layer),
            'elk.spacing.edgeNode': '18',
            'elk.spacing.edgeEdge': '14',
            'elk.spacing.edgeLabel': '4',
            'elk.layered.spacing.edgeNodeBetweenLayers': '18',
            'elk.edgeLabels.placement': 'CENTER',
            'elk.edgeLabels.inline': 'false',
            'org.eclipse.elk.json.edgeCoords': 'ROOT',
            'org.eclipse.elk.json.shapeCoords': 'ROOT',
            'elk.padding': '[top=0,left=0,bottom=0,right=0]'
        },
        children: [...(systemBox ? [SYSTEM] : []), ...visible.filter((id) => !showParent(id))].map(elkNode),
        edges: edges.map((e) => {
            const t = labelText(e)
            return {
                id: edgeKey(e),
                sources: [e.s],
                targets: [e.d],
                labels: t ? [{ text: t, width: Math.ceil(tw(fontR, t, F.edgeLabelSize)) + 10, height: 15 }] : []
            }
        })
    }
    const laid = await new ELK().layout(graph)
    const edgeOf = new Map(edges.map((e) => [edgeKey(e), e]))

    // Frame: header, diagram, steps, legend.
    const M = S.margin
    const HEADER = 72
    const stepRows = [...steps.values()].sort((a, b) => a.seq - b.seq)
    const STEP_W = stepRows.length ? Math.ceil(Math.max(...stepRows.map((r) => tw(fontR, r.text, F.textSize))) + 56) : 0
    const usedTypes = [...new Set(visible.filter((id) => !isContainer(id)).map((id) => (isExternal(id) ? 'external' : nodeById[id]['node-type'])))].sort()
    const legendItems = [
        ...(systemBox ? [{ t: 'system', text: 'The system' }] : []),
        ...usedTypes.map((t) => ({ t, text: t === 'external' ? brand.external.label : (brand.nodeTypes[t] ?? brand.nodeTypes.system).label })),
        ...(visible.some(isContainer) ? [{ t: 'component', text: 'Component' }] : []),
        ...(steps.size ? [{ t: 'step', text: 'Step of the flow' }] : []),
        ...(selection ? [{ t: 'selected', text: kind === 'view' ? 'Selected by the view' : 'This element' }] : [])
    ]
    const LEG_H = brand.legend ? 40 : 0
    const contentW = laid.width + (STEP_W ? STEP_W + 32 : 0)
    const contentH = Math.max(laid.height, stepRows.length * 22 + 30)
    const fixed = CANVAS[canvas]
    let W, Ht, scale
    if (fixed) {
        ;[W, Ht] = fixed
        scale = Math.min((W - 2 * M) / contentW, (Ht - 2 * M - HEADER - LEG_H) / contentH)
    } else {
        W = Math.max(contentW, tw(fontB, title, F.titleSize) + 260) + 2 * M
        Ht = HEADER + contentH + LEG_H + 2 * M
        scale = 1
    }
    const ox = (W - contentW * scale) / 2
    const oy = M + HEADER + (Ht - 2 * M - HEADER - LEG_H - contentH * scale) / 2

    // SVG.
    const out = []
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}" height="${f(Ht)}" viewBox="0 0 ${f(W)} ${f(Ht)}" font-family="${esc(F.family)}">`)
    out.push('<defs>')
    for (const [t, s] of Object.entries(brand.nodeTypes)) out.push(`<symbol id="icon-${t}" viewBox="${viewBox(s.icon)}">${svgInner(s.icon)}</symbol>`)
    if (brand.logo?.file) out.push(`<symbol id="brand-logo" viewBox="${viewBox(brand.logo.file)}">${svgInner(brand.logo.file)}</symbol>`)
    for (const [id, col] of [['arrow', C.edge], ['arrow-hl', C.highlight]]) {
        out.push(`<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${col}"/></marker>`)
    }
    out.push('</defs>')
    out.push(`<rect width="100%" height="100%" fill="${C.background}"/>`)
    out.push(`<text x="${f(M)}" y="${f(M + 24)}" font-size="${F.titleSize}" font-weight="bold" fill="${C.text}">${esc(title)}</text>`)
    out.push(`<text x="${f(M)}" y="${f(M + 46)}" font-size="${F.subtitleSize}" fill="${C.muted}">${esc(subtitle)}</text>`)
    if (brand.logo?.file) {
        const [, , lw, lh] = viewBox(brand.logo.file).split(/\s+/).map(Number)
        const h = brand.logo.height ?? 26
        out.push(`<use href="#brand-logo" x="${f(W - M - (h * lw) / lh)}" y="${f(M)}" width="${f((h * lw) / lh)}" height="${h}"/>`)
    }
    out.push(`<line x1="${f(M)}" y1="${f(M + 60)}" x2="${f(W - M)}" y2="${f(M + 60)}" stroke="${C.containerStroke}" stroke-width="1"/>`)
    out.push(`<g transform="translate(${f(ox)} ${f(oy)})${scale !== 1 ? ` scale(${f(scale)})` : ''}">`)

    const dim = (id) => emphasis.size > 0 && !emphasis.has(id)
    function drawNode(en) {
        if (en.id === SYSTEM) {
            out.push(`<g id="n-system"><rect x="${f(en.x)}" y="${f(en.y)}" width="${f(en.width)}" height="${f(en.height)}" rx="10" fill="${C.system}"/>`)
            out.push(`<use href="#icon-system" x="${f(en.x + PAD)}" y="${f(en.y + 18)}" width="${ICON + 4}" height="${ICON + 4}" color="${C.systemText}"/>`)
            out.push(`<text x="${f(en.x + PAD + ICON + 14)}" y="${f(en.y + 37)}" font-size="${F.nodeTitleSize + 4}" font-weight="bold" fill="${C.systemText}">${esc(title)}</text>`)
            out.push(`<text x="${f(en.x + PAD + ICON + 14)}" y="${f(en.y + 58)}" font-size="${F.textSize}" fill="${C.systemSubtext}">The system being designed</text></g>`)
            return
        }
        const n = nodeById[en.id]
        if (en.children) {
            const op = dim(en.id) && en.children.every((c) => dim(c.id)) ? ` opacity="${C.dimOpacity * 2}"` : ''
            const hl = selection?.has(en.id)
            out.push(`<g id="n-${esc(en.id)}"${op}><rect x="${f(en.x)}" y="${f(en.y)}" width="${f(en.width)}" height="${f(en.height)}" rx="12" fill="${C.container}" stroke="${hl ? C.highlight : C.containerStroke}" stroke-width="${hl ? 3 : 1.2}"/>`)
            out.push(`<text x="${f(en.x + 16)}" y="${f(en.y + 25)}" font-size="${F.nodeTitleSize}" font-weight="bold" fill="${C.text}">${esc(n.name ?? en.id)}</text></g>`)
            en.children.forEach(drawNode)
            return
        }
        const s = styleOf(en.id)
        const hl = selection?.has(en.id)
        out.push(`<g id="n-${esc(en.id)}"${dim(en.id) ? ` opacity="${C.dimOpacity}"` : ''}>`)
        out.push(`<rect x="${f(en.x)}" y="${f(en.y)}" width="${f(en.width)}" height="${f(en.height)}" rx="8" fill="${s.fill}" stroke="${hl ? C.highlight : s.stroke}" stroke-width="${hl ? 3 : 1.5}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>`)
        const icon = brand.nodeTypes[n['node-type']] ? n['node-type'] : 'system'
        out.push(`<use href="#icon-${icon}" x="${f(en.x + PAD)}" y="${f(en.y + (H - ICON) / 2)}" width="${ICON}" height="${ICON}" color="${s.stroke}"/>`)
        out.push(`<text x="${f(en.x + PAD + ICON + 10)}" y="${f(en.y + 25)}" font-size="${F.nodeTitleSize}" font-weight="bold" fill="${C.text}">${esc(n.name ?? en.id)}</text>`)
        out.push(`<text x="${f(en.x + PAD + ICON + 10)}" y="${f(en.y + 41)}" font-size="${F.textSize}" fill="${C.muted}">${esc(typeLabel(en.id))}</text>`)
        out.push('</g>')
    }
    ;(laid.children ?? []).forEach(drawNode)

    const labels = []
    const badges = []
    for (const le of laid.edges ?? []) {
        const e = edgeOf.get(le.id)
        const st = steps.get(e.id)
        const hl = st !== undefined
        const dimE = (steps.size && !hl) || (emphasis.size && !steps.size && (dim(e.s) || dim(e.d)))
        for (const sec of le.sections ?? []) {
            const pts = [sec.startPoint, ...(sec.bendPoints ?? []), sec.endPoint]
            out.push(`<path d="M${pts.map((p) => `${f(p.x)} ${f(p.y)}`).join('L')}" fill="none" stroke="${hl ? C.highlight : C.edge}" stroke-width="${hl ? 2.5 : 1.4}" marker-end="url(#${hl ? 'arrow-hl' : 'arrow'})"${dimE ? ` opacity="${C.dimOpacity}"` : ''}/>`)
            if (hl) {
                // The badge goes on the longest segment, at the first spot not too close to another badge.
                let a = pts[0]
                let b = pts[1]
                for (let i = 1; i < pts.length - 1; i++) {
                    if (Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y) > Math.hypot(b.x - a.x, b.y - a.y)) {
                        a = pts[i]
                        b = pts[i + 1]
                    }
                }
                let bx = (a.x + b.x) / 2
                let by = (a.y + b.y) / 2
                for (const t of [0.5, 0.3, 0.7, 0.15, 0.85, 0.4, 0.6]) {
                    const x = a.x + (b.x - a.x) * t
                    const y = a.y + (b.y - a.y) * t
                    if (badges.every((q) => Math.hypot(q.x - x, q.y - y) > 24)) {
                        bx = x
                        by = y
                        break
                    }
                }
                badges.push({ x: bx, y: by })
                out.push(`<circle cx="${f(bx)}" cy="${f(by)}" r="10" fill="${C.highlight}" stroke="#fff" stroke-width="2"/><text x="${f(bx)}" y="${f(by + 4)}" text-anchor="middle" font-size="11" font-weight="bold" fill="#fff">${st.seq}</text>`)
            }
        }
        for (const l of le.labels ?? []) {
            labels.push(`<g${dimE ? ` opacity="${C.dimOpacity}"` : ''}><rect x="${f(l.x)}" y="${f(l.y)}" width="${f(l.width)}" height="${f(l.height)}" rx="3" fill="${C.labelBackground}" opacity="0.92"/><text x="${f(l.x + 5)}" y="${f(l.y + 11)}" font-size="${F.edgeLabelSize}" fill="${C.muted}">${esc(l.text)}</text></g>`)
        }
    }
    out.push(...labels)

    if (stepRows.length) {
        const sx = laid.width + 32
        out.push(`<text x="${f(sx)}" y="14" font-size="${F.nodeTitleSize}" font-weight="bold" fill="${C.text}">Steps</text>`)
        stepRows.forEach((r, i) => {
            const y = 36 + i * 22
            out.push(`<circle cx="${f(sx + 10)}" cy="${f(y - 4)}" r="9" fill="${C.highlight}"/><text x="${f(sx + 10)}" y="${f(y)}" text-anchor="middle" font-size="10" font-weight="bold" fill="#fff">${r.seq}</text>`)
            out.push(`<text x="${f(sx + 28)}" y="${f(y)}" font-size="${F.textSize}" fill="${C.text}">${esc(r.text)}</text>`)
        })
    }
    out.push('</g>')

    if (brand.legend) {
        let x = M
        const y = Ht - M - 14
        out.push(`<line x1="${f(M)}" y1="${f(y - 22)}" x2="${f(W - M)}" y2="${f(y - 22)}" stroke="${C.containerStroke}" stroke-width="1"/>`)
        for (const it of legendItems) {
            if (it.t === 'system') out.push(`<rect x="${f(x)}" y="${f(y - 11)}" width="22" height="14" rx="3" fill="${C.system}"/>`)
            else if (it.t === 'component') out.push(`<rect x="${f(x)}" y="${f(y - 11)}" width="22" height="14" rx="3" fill="${C.container}" stroke="${C.containerStroke}"/>`)
            else if (it.t === 'step') out.push(`<circle cx="${f(x + 11)}" cy="${f(y - 4)}" r="8" fill="${C.highlight}"/>`)
            else if (it.t === 'selected') out.push(`<rect x="${f(x)}" y="${f(y - 11)}" width="22" height="14" rx="3" fill="#fff" stroke="${C.highlight}" stroke-width="2.5"/>`)
            else {
                const s = it.t === 'external' ? { ...brand.nodeTypes.system, ...brand.external } : (brand.nodeTypes[it.t] ?? brand.nodeTypes.system)
                out.push(`<rect x="${f(x)}" y="${f(y - 11)}" width="22" height="14" rx="3" fill="${s.fill}" stroke="${s.stroke}"${s.dash ? ' stroke-dasharray="4 3"' : ''}/>`)
            }
            out.push(`<text x="${f(x + 30)}" y="${f(y)}" font-size="${F.textSize}" fill="${C.muted}">${esc(it.text)}</text>`)
            x += 30 + tw(fontR, it.text, F.textSize) + 24
        }
        out.push(`<text x="${f(W - M)}" y="${f(y)}" text-anchor="end" font-size="${F.textSize - 1}" fill="${C.muted}">${esc(options.footer ?? 'Generated from the model')}</text>`)
    }
    out.push('</svg>')
    return out.join('\n') + '\n'
}

/** PNG of an SVG at 2x, drawn with the brand's own font files only, so it looks the same on every machine. */
export function toPng(svg, brand) {
    const r = new Resvg(svg, {
        fitTo: { mode: 'zoom', value: 2 },
        font: { fontFiles: [brand.font.regular, brand.font.bold], loadSystemFonts: false, defaultFontFamily: brand.font.family }
    })
    return r.render().asPng()
}
