// Which code-hosting platform an instance lives on, and a client for it (#111). The tooling reaches the platform only
// through the client this returns; see ./github.mjs for the shapes every adapter returns.
import { git } from '../git.mjs'
import { github } from './github.mjs'

export const PLATFORMS = ['github', 'gitlab']

/**
 * The platform and project of a remote URL: github.com and gitlab.com are known by host; any other host is returned
 * with platform null, because a host name cannot tell GitHub Enterprise from a self-managed GitLab.
 * https://host/a/b(.git), git@host:a/b(.git) and ssh://git@host[:port]/a/b(.git); GitLab projects may sit in subgroups.
 * @returns {{platform: string|null, host: string, repo: string}|null}
 */
export function remoteTarget(url) {
    const u = (url ?? '').trim()
    const m = /^(?:https?:\/\/(?:[^@/]+@)?|ssh:\/\/(?:[^@/]+@)?|[^@/\s]+@)([^/:\s]+)(?::\d+)?[:/](.+?)(?:\.git)?\/?$/.exec(u)
    if (!m) return null
    const [, host, repo] = m
    if (!/^[^/\s]+(\/[^/\s]+)+$/.test(repo)) return null
    const platform = host === 'github.com' ? 'github' : host === 'gitlab.com' ? 'gitlab' : null
    if (platform === 'github' && repo.split('/').length !== 2) return null
    return { platform, host, repo }
}

/**
 * Where the instance is hosted: aia.json `platform` (and `platform_host` for a self-managed host) wins; then the CI
 * environment (GITHUB_REPOSITORY in GitHub Actions, CI_PROJECT_PATH in GitLab CI); then the origin remote.
 * @returns {{platform: string|null, host: string|null, repo: string|null}}
 */
export function platformOf(root, config = null, env = process.env) {
    const configured = config?.platform ?? null
    if (env.GITHUB_REPOSITORY && (!configured || configured === 'github')) return { platform: 'github', host: env.GITHUB_SERVER_URL ? new URL(env.GITHUB_SERVER_URL).host : 'github.com', repo: env.GITHUB_REPOSITORY }
    if (env.CI_PROJECT_PATH && (!configured || configured === 'gitlab')) return { platform: 'gitlab', host: env.CI_SERVER_HOST ?? 'gitlab.com', repo: env.CI_PROJECT_PATH }
    const remote = root ? remoteTarget(git(root, ['remote', 'get-url', 'origin'], { allowFail: true })) : null
    return { platform: configured ?? remote?.platform ?? null, host: config?.platform_host ?? remote?.host ?? null, repo: remote?.repo ?? null }
}

/**
 * The client of a platform for one repository. Only GitHub has an adapter so far; the GitLab one follows (#111).
 * @param {{platform: string|null, repo: string}} target
 */
export function client(target, options = {}) {
    if (!target?.repo) throw new Error('no repository: pass --repo, or add an origin remote')
    if (target.platform === 'github' || target.platform === null) return github(target.repo, options)
    throw new Error(`the ${target.platform} platform is not supported yet (#111)`)
}
