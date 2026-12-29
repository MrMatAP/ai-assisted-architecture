import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { defaultRepo, githubRepo } from '../src/git.mjs'

test('the GitHub repository of a remote URL', () => {
    assert.equal(githubRepo('https://github.com/acme/library.git'), 'acme/library')
    assert.equal(githubRepo('https://github.com/acme/library'), 'acme/library')
    assert.equal(githubRepo('git@github.com:acme/library.git\n'), 'acme/library')
    assert.equal(githubRepo('https://gitlab.com/acme/library.git'), null)
    assert.equal(githubRepo(null), null)
})

test('the repository defaults to GITHUB_REPOSITORY, else the origin remote (#89)', (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'aia-git-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    spawnSync('git', ['init', '-q', dir])
    assert.equal(defaultRepo(dir, {}), null, 'no origin')
    spawnSync('git', ['-C', dir, 'remote', 'add', 'origin', 'git@github.com:acme/library.git'])
    assert.equal(defaultRepo(dir, {}), 'acme/library')
    assert.equal(defaultRepo(dir, { GITHUB_REPOSITORY: 'ci/repo' }), 'ci/repo')
})
