// The little git the tooling needs. Every call runs in the instance's own repository.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { movedPath } from './layout.mjs'

function sameDir(a, b) {
    try {
        return realpathSync(a) === realpathSync(b)
    } catch {
        return false
    }
}

export function git(root, args, { allowFail = false } = {}) {
    const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    if (r.status !== 0 && !allowFail) throw new Error(`git ${args.join(' ')}: ${(r.stderr || r.stdout).trim()}`)
    return r.status === 0 ? r.stdout : null
}

/** The GitHub repository of a remote URL, as owner/name, or null: https://github.com/o/n(.git) or git@github.com:o/n(.git). */
export function githubRepo(url) {
    return /github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/.exec((url ?? '').trim())?.[1] ?? null
}

/** The repository named by --repo, else GITHUB_REPOSITORY, else the GitHub repository of the origin remote. */
export function defaultRepo(root, env = process.env) {
    return env.GITHUB_REPOSITORY || githubRepo(git(root, ['remote', 'get-url', 'origin'], { allowFail: true }))
}

export const isRepo = (root) => git(root, ['rev-parse', '--is-inside-work-tree'], { allowFail: true })?.trim() === 'true'

/**
 * The current branch: in a pull request build of this very checkout, GITHUB_HEAD_REF (the checkout is a merge
 * commit there); otherwise the checked-out branch.
 */
export function currentBranch(root, env = process.env) {
    if (env.GITHUB_HEAD_REF && env.GITHUB_WORKSPACE && sameDir(env.GITHUB_WORKSPACE, root)) return env.GITHUB_HEAD_REF
    return git(root, ['rev-parse', '--abbrev-ref', 'HEAD'], { allowFail: true })?.trim() ?? null
}

/** Files changed since the merge base with <base>, committed or not, including untracked files. */
export function changedFiles(root, base) {
    const mergeBase = git(root, ['merge-base', base, 'HEAD']).trim()
    // A file only moved to the ADR-106 layout, unchanged, is not a change.
    const tracked = git(root, ['diff', '--name-status', '-M', mergeBase])
        .split('\n')
        .filter(Boolean)
        .flatMap((line) => {
            const [status, a, b] = line.split('\t')
            if (status === 'R100' && movedPath(a) === b) return []
            return [b ?? a]
        })
    const untracked = git(root, ['ls-files', '--others', '--exclude-standard']).split('\n')
    return { mergeBase, files: new Set([...tracked, ...untracked].filter(Boolean)) }
}

/** The highest vX.Y.Z tag reachable in the repository, or null. */
export function latestReleaseTag(root) {
    const tags = (git(root, ['tag', '--list', 'v*'], { allowFail: true }) ?? '').split('\n').filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
    const key = (t) => t.slice(1).split('.').map(Number)
    tags.sort((a, b) => {
        const [x, y] = [key(a), key(b)]
        return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
    })
    return tags.at(-1) ?? null
}
