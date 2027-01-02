import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { git } from '../src/git.mjs'
import { client, platformOf, remoteTarget } from '../src/platform/index.mjs'

test('a remote names its platform by host, and any other host leaves the platform open (#111)', () => {
    assert.deepEqual(remoteTarget('https://github.com/acme/library.git'), { platform: 'github', host: 'github.com', repo: 'acme/library' })
    assert.deepEqual(remoteTarget('git@github.com:acme/library.git\n'), { platform: 'github', host: 'github.com', repo: 'acme/library' })
    assert.deepEqual(remoteTarget('https://gitlab.com/acme/arch/library.git'), { platform: 'gitlab', host: 'gitlab.com', repo: 'acme/arch/library' })
    assert.deepEqual(remoteTarget('git@gitlab.com:acme/library.git'), { platform: 'gitlab', host: 'gitlab.com', repo: 'acme/library' })
    assert.deepEqual(remoteTarget('ssh://git@git.example.org:2222/team/library.git'), { platform: null, host: 'git.example.org', repo: 'team/library' })
    assert.deepEqual(remoteTarget('https://ci-token@git.example.org/team/sub/library'), { platform: null, host: 'git.example.org', repo: 'team/sub/library' })
    assert.equal(remoteTarget('https://github.com/acme/sub/library.git'), null, 'GitHub has no subgroups')
    assert.equal(remoteTarget('/local/path'), null)
    assert.equal(remoteTarget(null), null)
})

test('the platform comes from aia.json, then the CI environment, then the origin remote (#111)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'aia-platform-'))
    git(dir, ['init', '-q'])
    assert.deepEqual(platformOf(dir, null, {}), { platform: null, host: null, repo: null }, 'no origin')
    git(dir, ['remote', 'add', 'origin', 'https://git.example.org/team/library.git'])
    assert.deepEqual(platformOf(dir, null, {}), { platform: null, host: 'git.example.org', repo: 'team/library' }, 'a self-managed host needs aia.json')
    assert.deepEqual(platformOf(dir, { platform: 'gitlab' }, {}), { platform: 'gitlab', host: 'git.example.org', repo: 'team/library' })
    assert.deepEqual(platformOf(dir, { platform: 'gitlab', platform_host: 'gitlab.corp' }, {}).host, 'gitlab.corp')
    assert.deepEqual(platformOf(dir, null, { GITHUB_REPOSITORY: 'acme/library' }), { platform: 'github', host: 'github.com', repo: 'acme/library' })
    assert.deepEqual(platformOf(dir, null, { CI_PROJECT_PATH: 'team/library', CI_SERVER_HOST: 'gitlab.corp' }), { platform: 'gitlab', host: 'gitlab.corp', repo: 'team/library' })
    assert.equal(platformOf(dir, { platform: 'gitlab' }, { GITHUB_REPOSITORY: 'acme/library' }).platform, 'gitlab', 'aia.json wins over a foreign CI variable')
})

test('the client is GitHub for now, and refuses a platform without an adapter (#111)', () => {
    assert.equal(client({ platform: 'github', repo: 'acme/library' }).platform, 'github')
    assert.throws(() => client({ platform: 'gitlab', repo: 'team/library' }), /not supported yet/)
    assert.throws(() => client({ platform: 'github', repo: null }), /no repository/)
})
