// Drafting ADRs (ADR-4) and pull request text (ADR-14) for the branch skills.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse, stringify as yaml } from 'yaml'
import { splitFrontMatter } from './frontmatter.mjs'
import { git } from './git.mjs'
import { objectionLine } from './objections.mjs'
import { slug } from './structure.mjs'

const pad = (n) => String(n).padStart(4, '0')

/** Front-matter in the ADR-4 layout: one key per line, lists in flow style. */
function frontMatter(front) {
    const scalar = (v) => yaml(v, { lineWidth: 0 }).trim()
    const item = (v) => (v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${k}: ${scalar(x)}`).join(', ')} }` : scalar(v))
    return Object.entries(front)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.map(item).join(', ')}]` : scalar(v)}`)
        .join('\n') + '\n'
}

/** The ADR's id and file for an issue, and part n of a split issue. */
export function adrIdentity(issue, title, part = null) {
    const id = part ? `ADR-${issue}.${part}` : `ADR-${issue}`
    return { id, file: `docs/adr/${pad(issue)}-${slug(title)}.md` }
}

/**
 * The text of a drafted ADR from a parsed resolution comment.
 * @param {{issue: number, part?: number, title: string, date: string, author: string, claimedBy: string,
 *          context?: string, resolution: object, supersedes?: string[]}} d
 */
export function draftAdr(d) {
    const { id, file } = adrIdentity(d.issue, d.title, d.part)
    const r = d.resolution
    const front = {
        id,
        date: d.date,
        issue: d.issue,
        author: d.author,
        claimed_by: d.claimedBy,
        contributors: r.contributors.filter((c) => c !== d.claimedBy),
        ...(d.supersedes?.length ? { supersedes: d.supersedes } : {}),
        // Who dissented, so a missing approval of theirs is reported with the dissent on record (ADR-119).
        ...(r.dissent?.length ? { dissent: r.dissent.map((x) => x.person).filter(Boolean) } : {}),
        introduces: r.elements.introduces,
        changes: r.elements.changes,
        removes: r.elements.removes,
        concerns: r.elements.concerns
    }
    const points = r.decision.filter((p) => !/^Term \*/.test(p))
    const body = [
        `# ${d.title}`,
        '',
        d.context?.trim() || '<!-- One to three sentences of context: why this needed deciding. -->',
        '',
        points.length === 1 ? points[0] : points.map((p, i) => `${i + 1}. ${p}`).join('\n'),
        ...(r.alternatives.length || r.dissent?.length
            ? ['', '## Considered Options', '', ...r.alternatives.map((a) => `- ${a}`), ...(r.dissent ?? []).map((x) => `- Held by ${x.text}`)]
            : [])
    ]
    return { id, file, text: `---\n${frontMatter(front)}---\n\n${body.join('\n')}\n` }
}

/** What kind of change a branch carries (ADR-14). */
export function branchKind(branch) {
    let m
    if ((m = /^aia\/(\d+)(?:\.(\d+))?-(.+)$/.exec(branch))) return { kind: 'decision', issue: Number(m[1]), part: m[2] ? Number(m[2]) : null, slug: m[3] }
    if ((m = /^aia\/fix-(.+)$/.exec(branch))) return { kind: 'fix', slug: m[1] }
    if ((m = /^aia\/handoff-(.+)$/.exec(branch))) return { kind: 'handoff', slug: m[1] }
    if ((m = /^aia\/version-(\d+\.\d+)$/.exec(branch))) return { kind: 'version', version: m[1] }
    if (branch === 'aia/bootstrap') return { kind: 'bootstrap' }
    // Each later run of /aia:bootstrap has a branch of its own, so an earlier branch never blocks it (#99).
    if ((m = /^aia\/bootstrap-settings-(\d{8})$/.exec(branch))) return { kind: 'bootstrap', settings: m[1] }
    if ((m = /^aia\/upgrade-(\d+\.\d+\.\d+)$/.exec(branch))) return { kind: 'bootstrap', upgrade: m[1] }
    return null
}

function adrOf(root, issue, part) {
    const dir = join(root, 'docs', 'adr')
    const want = part ? `ADR-${issue}.${part}` : `ADR-${issue}`
    for (const f of existsSync(dir) ? (git(root, ['ls-files', '--others', '--cached', '--exclude-standard', 'docs/adr']) ?? '').split('\n').filter(Boolean) : []) {
        const { data, body } = splitFrontMatter(readFileSync(join(root, f), 'utf8'))
        if (data?.id === want) return { file: f, data, title: /^#\s+(.+)$/m.exec(body)?.[1].trim() ?? want, gist: body.replace(/^#.*$/m, '').replace(/<!--[\s\S]*?-->/g, '').trim().split(/\n\s*\n/)[0] ?? '' }
    }
    return null
}

function deferralsAdded(root, base) {
    const read = (t) => (t ? (parse(t) ?? []) : [])
    const now = read(existsSync(join(root, 'docs/deferrals.yml')) ? readFileSync(join(root, 'docs/deferrals.yml'), 'utf8') : '')
    const before = new Set(read(git(root, ['show', `${base}:docs/deferrals.yml`], { allowFail: true })).map((d) => d.finding))
    return now.filter((d) => !before.has(d.finding))
}

/**
 * The pull request's title and body for a branch.
 * @param {{branch: string, base: string, verify?: object, last?: boolean, description?: string,
 *          users?: Record<string, {id?: number, name?: string}>}} o
 */
export function pullRequestText(root, o) {
    const k = branchKind(o.branch)
    if (!k) throw new Error(`'${o.branch}' is not a branch of the methodology (ADR-14)`)
    const lines = []
    let title
    let contributors = []
    if (k.kind === 'decision') {
        const adr = adrOf(root, k.issue, k.part)
        if (!adr) throw new Error(`no ADR with id ADR-${k.issue}${k.part ? `.${k.part}` : ''} on this branch`)
        title = `${adr.data.id}: ${adr.title}`
        lines.push(o.last === false ? `Refs #${k.issue}` : `Closes #${k.issue}`, '', adr.gist)
        const el = ['introduces', 'changes', 'removes', 'concerns'].filter((x) => adr.data[x]?.length).map((x) => `${x} ${adr.data[x].map((i) => `\`${i}\``).join(', ')}`)
        if (el.length) lines.push('', `**Elements:** ${el.join('; ')}`)
        contributors = [adr.data.claimed_by, ...(adr.data.contributors ?? [])]
    } else if (k.kind === 'fix') {
        title = `Fix: ${o.description ?? k.slug.replace(/-/g, ' ')}`
        lines.push(o.description ?? '')
    } else if (k.kind === 'handoff') {
        const ids = o.verify?.readiness ?? []
        title = `Hand off: ${ids.join(', ') || k.slug}`
        lines.push(`Hands off ${ids.map((i) => `\`${i}\``).join(', ')} (ADR-12). The lead architect's approval declares the hand-off.`)
    } else if (k.kind === 'version') {
        title = `Version ${k.version}`
        lines.push(`Changes the architecture version to ${k.version}.`)
    } else if (k.upgrade) {
        title = `Upgrade to methodology v${k.upgrade}`
        lines.push(
            `Moves the instance to methodology v${k.upgrade} (ADR-23): \`methodology\` in \`aia.json\`, the commit hash in the workflow stubs and the agent pins present.`,
            '',
            `Once it merges, each participant updates their agent's plugin to v${k.upgrade} and restarts it.`
        )
        if (o.description) lines.push('', o.description)
    } else if (k.settings) {
        title = `Reconfigure the instance${o.description ? `: ${o.description}` : ''}`
        lines.push('Changes the configuration of the instance with `/aia:bootstrap` (ADR-23).')
    } else {
        title = 'Bootstrap the instance'
        lines.push(o.description ?? 'Sets up the instance with `/aia:bootstrap` (ADR-23).')
    }
    // Objections the participant went on despite (ADR-119, notification), for reviewers and the lead architect.
    const unsettled = o.objections?.unsettled ?? []
    if (unsettled.length) lines.push('', '**Unsettled objections:**', ...unsettled.map((x) => `- ${objectionLine(x, o.objections.issue)}`))
    const added = deferralsAdded(root, o.base)
    if (added.length) lines.push('', '**Deferrals added:**', ...added.map((d) => `- \`${d.finding}\` → #${d.issue}: ${d.reason ?? ''}`))
    if (o.verify) {
        const s = o.verify.summary
        lines.push('', `**aia verify:** ${s.errors} error(s), ${s.warnings} warning(s)${s.advice ? `, ${s.advice} advice` : ''}.`)
    }
    const trailers = [...new Set(contributors.filter((c) => typeof c === 'string' && c))].map((login) => {
        const u = o.users?.[login] ?? {}
        return `Co-authored-by: ${u.name ?? login} <${u.id ? `${u.id}+` : ''}${login}@users.noreply.github.com>`
    })
    if (trailers.length) lines.push('', ...trailers)
    return { title, body: lines.join('\n').replace(/^\n+/, '').trim() + '\n' }
}
