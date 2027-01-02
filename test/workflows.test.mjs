import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const TEMPLATES = new URL('../packages/aia/templates/workflows/', import.meta.url)

test('every instance stub is managed, pinned by a placeholder, and calls a reusable workflow that exists', () => {
    const stubs = readdirSync(TEMPLATES).filter((f) => f.endsWith('.yml')).sort()
    assert.deepEqual(stubs, ['aia-main.yml', 'aia-notify.yml', 'aia-pr.yml'])
    for (const f of stubs) {
        const text = readFileSync(new URL(f, TEMPLATES), 'utf8')
        assert.match(text, /^# managed by aia-bootstrap/, f)
        const m = /uses: MrMatAP\/ai-assisted-architecture\/\.github\/workflows\/([\w-]+\.yml)@__AIA_SHA__ # __AIA_VERSION__/.exec(text)
        assert.ok(m, `${f} calls a reusable workflow pinned by __AIA_SHA__`)
        const reusable = new URL(`../.github/workflows/${m[1]}`, import.meta.url)
        assert.ok(existsSync(reusable), `${m[1]} exists`)
        assert.match(readFileSync(reusable, 'utf8'), /workflow_call:/, `${m[1]} is reusable`)
    }
})

test('the build never cancels a run in progress', () => {
    for (const f of [new URL('aia-main.yml', TEMPLATES), new URL('../.github/workflows/aia-main.yml', import.meta.url)]) {
        assert.match(readFileSync(f, 'utf8'), /cancel-in-progress: false/)
    }
})

test('every skill the methodology specifies is in the plugin, and nothing else', () => {
    const specified = readdirSync(new URL('../docs/skills/', import.meta.url)).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort()
    const skills = new URL('../plugins/aia/skills/', import.meta.url)
    const present = readdirSync(skills, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
    assert.deepEqual(present, specified)
    for (const s of present) {
        const text = readFileSync(new URL(`${s}/SKILL.md`, skills), 'utf8')
        assert.match(text, new RegExp(`^---\\nname: ${s}\\ndescription: .+\\n---\\n`), s)
        assert.match(text, /RULES\.md/, `${s} reads the shared rules`)
    }
})

test('an approval or a withdrawal re-runs the aia-pr check, and nothing else does (ADR-93)', async () => {
    const { parse } = await import('yaml')
    const stub = parse(readFileSync(new URL('aia-pr.yml', TEMPLATES), 'utf8'))
    assert.deepEqual(stub.on.pull_request.types, ['opened', 'synchronize', 'reopened', 'ready_for_review'])
    // Build pull requests change only the outputs; no run is started for them (#101).
    assert.deepEqual(stub.on.pull_request['paths-ignore'], ['docs/architecture/**'])
    assert.deepEqual(stub.on.pull_request_review.types, ['submitted', 'edited', 'dismissed'])
    assert.deepEqual(stub.on.issue_comment.types, ['created', 'edited', 'deleted'])
    const job = stub.jobs.aia
    // A comment counts only on a pull request, and only with ADR-74's phrases on its first line.
    assert.match(job.if, /github\.event_name != 'issue_comment'/)
    assert.match(job.if, /github\.event\.issue\.pull_request/)
    assert.match(job.if, /startsWith\(github\.event\.comment\.body, '\*\*Approved\*\*'\)/)
    assert.match(job.if, /startsWith\(github\.event\.comment\.body, '\*\*Withdrawn\*\*'\)/)
    // The group is on the job, so a skipped comment cancels nothing; approval runs have a group of their own.
    assert.equal(stub.concurrency, undefined)
    assert.match(job.concurrency.group, /'change' \|\| 'approval'/)
    // Approval runs get no API key.
    assert.match(job.secrets['anthropic-api-key'], /github\.event_name == 'pull_request' && secrets\.ANTHROPIC_API_KEY/)

    const reusable = parse(readFileSync(new URL('../.github/workflows/aia-pr.yml', import.meta.url), 'utf8'))
    const steps = reusable.jobs.verify.steps
    const step = (name) => steps.find((s) => s.name === name)
    assert.match(reusable.jobs.verify.env.PR, /github\.event\.issue\.number/)
    assert.match(step('Check out the pull request').with.ref, /refs\/pull\/\{0\}\/merge/)
    assert.match(step('Resolve the pull request').run, /gh pr view/)
    assert.match(step('AI advice').if, /env\.APPROVAL_RUN != 'true'/)
    assert.match(step('Comment on the pull request').run, /APPROVAL_RUN" = true/)
    // Event values reach the shell through env, never by interpolation.
    for (const s of steps) if (s.run) assert.doesNotMatch(s.run, /\$\{\{\s*github\.event\./, s.name)
})

test('aia-notify keeps aia:challenged current on the events of a challenge (ADR-98)', async () => {
    const { parse } = await import('yaml')
    const stub = parse(readFileSync(new URL('aia-notify.yml', TEMPLATES), 'utf8'))
    assert.deepEqual(stub.on.issues.types, ['labeled', 'unlabeled', 'opened', 'edited', 'closed', 'reopened'])
    const reusable = parse(readFileSync(new URL('../.github/workflows/aia-notify.yml', import.meta.url), 'utf8'))
    assert.match(reusable.jobs.notify.if, /github\.event\.action == 'labeled'/, 'mentions stay on labeled only')
    const job = reusable.jobs.challenged
    assert.match(job.if, /'aia:challenge'/)
    for (const a of ['opened', 'edited', 'closed', 'reopened', 'labeled', 'unlabeled']) assert.match(job.if, new RegExp(`"${a}"`))
    assert.equal(job.env.BEFORE, '${{ github.event.changes.body.from }}')
    const run = job.steps.find((s) => s.name === 'Keep aia:challenged current').run
    assert.match(run, /aia challenged --repo "\$GITHUB_REPOSITORY" --body-file build\/challenge-now\.md --body-file build\/challenge-before\.md/)
    for (const s of job.steps) if (s.run) assert.doesNotMatch(s.run, /\$\{\{\s*github\.event\./, s.name)
})

test('build pull requests skip aia-pr, and merged build branches are deleted (#101)', async () => {
    const { parse } = await import('yaml')
    const stub = parse(readFileSync(new URL('aia-pr.yml', TEMPLATES), 'utf8'))
    assert.match(stub.jobs.aia.if, /^!startsWith\(github\.event\.pull_request\.head\.ref, 'integration\/'\) &&/)
    const main = parse(readFileSync(new URL('../.github/workflows/aia-main.yml', import.meta.url), 'utf8'))
    const names = main.jobs.build.steps.map((s) => s.name)
    assert.ok(names.includes("Release this merge's build") && names.includes('Release earlier builds not yet released'))
    const find = main.jobs.build.steps.find((s) => s.name === 'Find merged builds without a release').run
    assert.match(find, /jq -r '\.\[\]\.headRefName' build\/merged-builds\.json/)
    assert.match(find, /gh api -X DELETE "repos\/\$\{GITHUB_REPOSITORY\}\/git\/refs\/heads\/\$\{branch\}"/)
})

test('with approvals ignored, an approval run stops after reading aia.json (ADR-120)', async () => {
    const { parse } = await import('yaml')
    const job = Object.values(parse(readFileSync(new URL('../.github/workflows/aia-pr.yml', import.meta.url), 'utf8')).jobs)[0]
    const pick = job.steps.find((s) => s.name === 'Pick the tooling').run
    assert.match(pick, /\[ "\$APPROVAL_RUN" = true \] && \[ "\$approvals" = ignore \]/)
    assert.match(pick, /echo "SKIP=true" >> "\$GITHUB_ENV"/)
    const after = job.steps.slice(job.steps.findIndex((s) => s.name === 'Pick the tooling') + 1)
    for (const s of after) assert.match(String(s.if), /env\.SKIP != 'true'/, s.name)
})

test('aia-pr asks the approvers after verify, and asking never fails the check (ADR-120, #135)', async () => {
    const { parse } = await import('yaml')
    const job = Object.values(parse(readFileSync(new URL('../.github/workflows/aia-pr.yml', import.meta.url), 'utf8')).jobs)[0]
    const names = job.steps.map((s) => s.name)
    assert.ok(names.indexOf('Ask the approvers') > names.indexOf('Verify'))
    const ask = job.steps.find((s) => s.name === 'Ask the approvers')
    assert.match(ask.run, /aia ask --repo "\$GITHUB_REPOSITORY" --pr "\$PR" --verify build\/verify\.json \|\| true/)
    assert.match(ask.if, /env\.SKIP != 'true'/)
})
