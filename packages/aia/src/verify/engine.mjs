// aia verify's engine (ADR-7): run the checks, compare with the base so only introduced findings are errors, apply
// deferrals, and summarise.
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { changedFiles, currentBranch, git, isRepo, latestReleaseTag } from '../git.mjs'
import { finding } from './codes.mjs'
import { checkGitHub, ignoredApprovals } from './github-checks.mjs'
import { checkChanges, checkReadiness, checkVersion, loadInstance, STATIC_CHECKS } from './checks.mjs'

function staticFindings(instance) {
    return STATIC_CHECKS.flatMap((check) => check(instance))
}

/** Run the static checks on a commit, in a scratch worktree. */
function atRef(root, ref, opts) {
    const dir = mkdtempSync(join(tmpdir(), 'aia-verify-base-'))
    try {
        git(root, ['worktree', 'add', '--detach', '--force', dir, ref])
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
 * @param {{base?: string, branch?: string, readiness?: string[], validateWithCalm?: boolean}} options
 */
export function verify(root, { base, branch, readiness = [], validateWithCalm = true, github = null } = {}) {
    const instance = loadInstance(root, { validateWithCalm })
    let findings = staticFindings(instance)
    const repo = isRepo(root) && realpathSync(git(root, ['rev-parse', '--show-toplevel']).trim()) === realpathSync(root)
    if (repo) findings.push(...checkVersion(instance, latestReleaseTag(root)))

    let baseInfo = null
    let baseInstance = null
    if (base && repo) {
        const { mergeBase, files } = changedFiles(root, base)
        const atBase = atRef(root, mergeBase, { validateWithCalm })
        baseInstance = atBase.instance
        const onBase = new Set(atBase.findings.map((f) => f.fingerprint))
        findings = findings.map((f) => (onBase.has(f.fingerprint) && f.severity === 'error' ? { ...f, severity: 'warning', onBase: true } : f))
        const b = branch ?? currentBranch(root)
        findings.push(...checkChanges(instance, { changed: files, branch: b, baseDoc: atBase.instance.doc }))
        baseInfo = { ref: base, mergeBase, branch: b, changed: files.size }
    }
    // "auto": the elements this change hands off, whose spec source gains handed_off (ADR-12).
    if (readiness === 'auto') readiness = handedOffNow(instance, baseInstance)
    if (readiness.length) findings.push(...checkReadiness(instance, readiness))
    const notices = []
    const info = []
    if (github?.data) {
        const changed = baseInfo ? changedFiles(root, base).files : new Set()
        const changedAdrs = instance.adrs.filter((a) => changed.has(a.file))
        findings.push(...checkGitHub(instance, github.data, { changedAdrs, readiness, baseConfig: baseInstance?.config ?? null, changed }))
        info.push(...ignoredApprovals(instance, github.data))
    } else if (github?.notice) notices.push(github.notice)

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
        if (!matched.has(fp)) findings.push(finding('AIA-W002', fp, `the deferral '${fp}' (issue ${d.issue ?? '?'}) matches no finding; remove it`, 'docs/deferrals.yml'))
    }

    findings.sort((a, b) => order(a) - order(b) || (a.fingerprint < b.fingerprint ? -1 : a.fingerprint > b.fingerprint ? 1 : 0))
    const count = (s) => findings.filter((f) => f.severity === s).length
    return { base: baseInfo, readiness, notices, info, findings, summary: { errors: count('error'), warnings: count('warning'), advice: count('advice') } }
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
