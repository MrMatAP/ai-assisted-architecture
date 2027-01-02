// aia verify's engine (ADR-7): run the checks, compare with the base so only introduced findings are errors, apply
// deferrals, and summarise.
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { changedFiles, currentBranch, git, isRepo, latestReleaseTag } from '../git.mjs'
import { finding } from './codes.mjs'
import { migrateLayout, oldLayout } from '../layout.mjs'
import { approvalMode, behindNotice, checkGitHub, consultedExperts, ignoredApprovals, lapsedApprovals, loginTest, nameOnly, rulesetNotice, selfApprovals } from './github-checks.mjs'
import { checkChanges, checkReadiness, checkVersion, loadInstance, STATIC_CHECKS } from './checks.mjs'

function staticFindings(instance) {
    return STATIC_CHECKS.flatMap((check) => check(instance))
}

/** Run the static checks on a commit, in a scratch worktree. */
function atRef(root, ref, opts) {
    const dir = mkdtempSync(join(tmpdir(), 'aia-verify-base-'))
    try {
        git(root, ['worktree', 'add', '--detach', '--force', dir, ref])
        // A base before ADR-106 is read in the new layout, so the upgrade's moves compare as unchanged.
        migrateLayout(dir, { useGit: false })
        const instance = loadInstance(dir, opts)
        return { instance, findings: staticFindings(instance) }
    } finally {
        git(root, ['worktree', 'remove', '--force', dir], { allowFail: true })
        rmSync(dir, { recursive: true, force: true })
    }
}

/**
 * Verify an instance.
 * @param {string} root
 * @param {{base?: string, branch?: string, readiness?: string[], validateWithCalm?: boolean, notLast?: boolean,
 *          github?: {data: object|null, notice: string|null, repo?: string, pr?: number|string|null}|null}} options
 *   notLast: the change is a part of a split issue other than the last, so it closes no ticket (ADR-14)
 */
export function verify(root, { base, branch, readiness = [], validateWithCalm = true, github = null, notLast = false } = {}) {
    if (oldLayout(root)) {
        const f = finding('AIA-E017', 'layout', 'this instance uses the layout before ADR-106 (docs/): run /aia:bootstrap to upgrade, which moves it to src/, drafted/ and generated/', 'aia.json')
        return { base: null, readiness: null, github: null, asking: null, notices: [], info: [], findings: [f], summary: { errors: 1, warnings: 0, advice: 0 } }
    }
    const instance = loadInstance(root, { validateWithCalm })
    let findings = staticFindings(instance)
    let unwrittenLine = null
    const repo = isRepo(root) && realpathSync(git(root, ['rev-parse', '--show-toplevel']).trim()) === realpathSync(root)
    if (repo) findings.push(...checkVersion(instance, latestReleaseTag(root)))

    let baseInfo = null
    let baseInstance = null
    let pins = []
    if (base && repo) {
        const { mergeBase, files } = changedFiles(root, base)
        const atBase = atRef(root, mergeBase, { validateWithCalm })
        baseInstance = atBase.instance
        const onBase = new Set(atBase.findings.map((f) => f.fingerprint))
        findings = findings.map((f) => (onBase.has(f.fingerprint) && f.severity === 'error' ? { ...f, severity: 'warning', onBase: true } : f))
        // Narrative unwritten on main already is one information line, not a warning on every pull request (ADR-106).
        const unwritten = findings.filter((f) => f.code === 'AIA-W004' && onBase.has(f.fingerprint))
        if (unwritten.length) {
            findings = findings.filter((f) => !unwritten.includes(f))
            unwrittenLine = `Not yet written: ${unwritten.map((f) => f.message.replace(/:.*$/, '')).join(', ')} (ADR-106).`
        }
        const b = branch ?? currentBranch(root)
        findings.push(...checkChanges(instance, { changed: files, branch: b, baseDoc: atBase.instance.doc }))
        baseInfo = { ref: base, mergeBase, branch: b, changed: files.size }
        pins = droppedPins(root, mergeBase)
    }
    // "auto": the elements this change hands off, whose spec source gains handed_off (ADR-12).
    if (readiness === 'auto') readiness = handedOffNow(instance, baseInstance)
    if (readiness.length) findings.push(...checkReadiness(instance, readiness))
    const notices = []
    const info = []
    let consulted = []
    if (unwrittenLine) info.push(unwrittenLine)
    const changed = baseInfo ? changedFiles(root, base).files : new Set()
    const changedAdrs = instance.adrs.filter((a) => changed.has(a.file))
    // Without a pull request, the change closes the tickets of its ADRs, as /aia:merge will write (#95).
    const closes = notLast ? [] : changedAdrs.map((a) => a.data.issue).filter((n) => Number.isInteger(Number(n)))
    if (github?.data) {
        const lastChanges = baseInfo && approvalMode(instance.config).mode === 'enforced' ? lastChangesOf(root, baseInfo.mergeBase, changedAdrs) : {}
        findings.push(...checkGitHub(instance, github.data, { changedAdrs, readiness, baseConfig: baseInstance?.config ?? null, baseDeferrals: baseInstance ? baseInstance.deferrals : null, changed, closes, lastChanges }))
        info.push(...ignoredApprovals(instance, github.data), ...selfApprovals(instance, github.data, changedAdrs), ...lapsedApprovals(instance, github.data, changedAdrs, lastChanges))
        const behind = behindNotice(github.data)
        if (behind) info.push(behind)
        const rules = rulesetNotice(instance, github.data)
        if (rules) notices.push(rules)
        consulted = consultedExperts(instance, github.data, changedAdrs)
        const isPersonLogin = loginTest(instance.config)
        for (const c of consulted) info.push(`${isPersonLogin(c.person) ? `@${c.person}` : c.person} (${c.discipline}) is consulted: their review is requested and not counted (ADR-71).`)
    }
    const approvals = approvalMode(instance.config)
    if (approvals.mode === 'ignore') info.push('No approvals were sought: `review.approvals` is `ignore` (ADR-120).')
    if (approvals.deprecated) notices.push(`review.enforce is deprecated: it reads as review.approvals "${approvals.mode}"; /aia:bootstrap rewrites it (ADR-120).`)
    info.push(...handedOffNotes(instance, changed, changedAdrs))
    info.push(...pins)
    const githubRun = github?.data
        ? { ran: true, repo: github.repo ?? null, pr: github.data.pullRequest?.number ?? (github.pr ? Number(github.pr) : null) }
        : { ran: false, reason: github?.notice ?? 'not requested (pass --github)' }

    // Deferrals turn deferrable errors into warnings; an entry nothing matches is itself reported.
    const deferred = new Map((instance.deferrals ?? []).map((d) => [String(d.finding ?? '').trim(), d]))
    const matched = new Set()
    findings = findings.map((f) => {
        const d = deferred.get(f.fingerprint)
        if (!d) return f
        matched.add(f.fingerprint)
        if (!f.deferrable || f.severity !== 'error') return f
        return { ...f, severity: 'warning', deferred: { issue: d.issue, reason: d.reason } }
    })
    for (const [fp, d] of deferred) {
        if (!matched.has(fp)) findings.push(finding('AIA-W002', fp, `the deferral '${fp}' (issue ${d.issue ?? '?'}) matches no finding; remove it`, 'src/deferrals.yml'))
    }

    findings.sort((a, b) => order(a) - order(b) || (a.fingerprint < b.fingerprint ? -1 : a.fingerprint > b.fingerprint ? 1 : 0))
    const count = (s) => findings.filter((f) => f.severity === s).length
    // Who aia ask requests a review from (ADR-120): the approvals still missing, and the consulted experts.
    const asking = github?.data && approvalMode(instance.config).mode !== 'ignore'
        ? { approvers: [...new Set(findings.filter((f) => f.ask && !f.deferred).flatMap((f) => f.ask))].sort(), consulted, names: [...nameOnly(instance.config)].sort() }
        : null
    return { base: baseInfo, readiness, github: githubRun, asking, notices, info, findings, summary: { errors: count('error'), warnings: count('warning'), advice: count('advice') } }
}

/**
 * For each ADR, the last commit since the merge base that changed it or a model fragment of an element it names, merges
 * left out (a pull request's checkout is a merge commit made at checkout time). ADR-120.
 */
export function lastChangesOf(root, mergeBase, adrs) {
    const out = {}
    for (const a of adrs) {
        const ids = ['introduces', 'changes', 'removes', 'concerns'].flatMap((k) => a.data[k] ?? [])
        const files = [a.file, ...ids.flatMap((id) => ['nodes', 'relationships', 'flows'].map((d) => `drafted/model/${d}/${id}.json`))]
        const line = git(root, ['log', '-1', '--no-merges', '--format=%H %cI', `${mergeBase}..HEAD`, '--', ...files], { allowFail: true })?.trim()
        if (line) {
            const [sha, at] = line.split(' ')
            out[a.data.id] = { sha, at }
        }
    }
    return out
}

const PIN_FILES = { '.claude/settings.json': 'Claude Code' }

/** The pins of an agent that the change removes (ADR-77 allows it): information, so that it is not unnoticed (#99). */
export function droppedPins(root, mergeBase) {
    const notes = []
    for (const [file, agent] of Object.entries(PIN_FILES)) {
        const pinned = (text) => {
            try {
                return Boolean(JSON.parse(text)?.extraKnownMarketplaces?.aia)
            } catch {
                return false
            }
        }
        const before = git(root, ['show', `${mergeBase}:${file}`], { allowFail: true })
        if (!before || !pinned(before)) continue
        let now = null
        try {
            now = readFileSync(join(root, file), 'utf8')
        } catch {}
        if (!now || !pinned(now)) notes.push(`The ${agent} pin in \`${file}\` is removed: participants using ${agent} install the aia plugin themselves, at the release in aia.json (ADR-77).`)
    }
    return notes
}

/**
 * The engineer and runtime contacts of every handed-off element the change touches (ADR-9): information, never a
 * finding. An element is touched when its spec source or its model fragment changes, or a changed ADR names it.
 */
export function handedOffNotes(instance, changed, changedAdrs = []) {
    const named = new Set(changedAdrs.flatMap((a) => ['introduces', 'changes', 'removes', 'concerns'].flatMap((k) => a.data[k] ?? [])))
    const defaults = instance.config?.runtime_defaults ?? {}
    const notes = []
    for (const kind of ['components', 'flows']) {
        for (const [id, s] of instance.specs[kind]) {
            if (!s.data.handed_off) continue
            const touched = named.has(id) || changed.has(s.file) || [...changed].some((f) => f.startsWith('drafted/model/') && f.endsWith(`/${id}.json`))
            if (!touched) continue
            const owners = s.data.owners ?? {}
            const who = owners.engineering ? `@${owners.engineering}` : 'no engineer recorded'
            const rt = owners.runtime ?? {}
            const field = (k) => rt[k] ?? defaults[k]
            const contacts = kind === 'components' || ['ops_team', 'ops_head', 'hotline'].some((k) => rt[k])
                ? `; Ops team ${field('ops_team') ?? 'not recorded'}, Ops head ${field('ops_head') ?? 'not recorded'}, hotline ${field('hotline') ?? 'not recorded'}`
                : ''
            notes.push(`\`${id}\` is handed off (since ${s.data.handed_off}): engineer ${who}${contacts}.`)
        }
    }
    return notes
}

/** Ids whose spec source has handed_off now but not on the base. */
export function handedOffNow(instance, baseInstance) {
    const ids = []
    for (const kind of ['components', 'flows']) {
        for (const [id, s] of instance.specs[kind]) {
            if (s.data.handed_off && !baseInstance?.specs[kind].get(id)?.data.handed_off) ids.push(id)
        }
    }
    return ids.sort()
}

const order = (f) => ({ error: 0, warning: 1, advice: 2 })[f.severity] ?? 3
