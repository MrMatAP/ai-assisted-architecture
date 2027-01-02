import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply, applyLabels, bootstrapLabels, currentAnswers, foreignWorkflows, formChanges, migrateReview, pending, plan, upgrade } from '../src/bootstrap.mjs'
import { verify } from '../src/verify/engine.mjs'

const SHA = '1'.repeat(40)
const ANSWERS = {
    name: 'Bookshop',
    description: 'Invented example: an online bookshop.',
    version: '0.1',
    methodology: '0.1.5',
    sha: SHA,
    roles: { lead_architect: 'lead-login', disciplines: { security: ['sec-login', { name: 'Jane Example' }] } },
    runtime_defaults: { ops_team: 'Shop operations', ops_head: 'Head of operations', hotline: '+00 000 000' },
    build: { auto_merge: true },
    review: { approvals: 'notification' },
    labels: { proposed_stale_days: 5 },
    verify: { ai_advice_in_ci: false },
    feedback: { repository: 'MrMatAP/ai-assisted-architecture' }
}

function emptyRepo(t) {
    const dir = mkdtempSync(join(tmpdir(), 'aia-bootstrap-'))
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    return dir
}
const read = (dir, p) => readFileSync(join(dir, p), 'utf8')

test('an empty repository becomes an instance that verifies without errors', (t) => {
    const dir = emptyRepo(t)
    const written = apply(dir, plan(dir, ANSWERS))
    for (const p of ['aia.json', 'drafted/model/architecture.json', 'src/architecture/01-introduction-and-goals.md', '.github/workflows/aia-pr.yml', '.claude/settings.json', '.github/ISSUE_TEMPLATE/aia-question.yml', 'AGENTS.md', '.aia/agents/domain.md', '.gitignore', 'GLOSSARY.md'])
        assert.ok(written.includes(p), p)
    const config = JSON.parse(read(dir, 'aia.json'))
    assert.equal(config.methodology, '0.1.5')
    assert.equal(config.version, '0.1')
    assert.match(read(dir, '.github/workflows/aia-main.yml'), new RegExp(`aia-main.yml@${SHA} # v0.1.5`))
    assert.match(read(dir, '.github/workflows/aia-main.yml'), /^# managed by aia-bootstrap/)
    assert.equal(JSON.parse(read(dir, '.claude/settings.json')).extraKnownMarketplaces.aia.source.ref, 'v0.1.5')
    assert.match(read(dir, '.github/ISSUE_TEMPLATE/aia-question.yml'), /- "security"/)
    const r = verify(dir, { validateWithCalm: false })
    assert.equal(r.summary.errors, 0, JSON.stringify(r.findings.filter((f) => f.severity === 'error')))
})

test('run again, it offers the current values and changes only its own files', (t) => {
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    writeFileSync(join(dir, 'src/architecture/01-introduction-and-goals.md'), 'Our goals.\n')
    writeFileSync(join(dir, 'AGENTS.md'), read(dir, 'AGENTS.md') + '\n## Our own section\n')
    const current = currentAnswers(dir)
    assert.equal(current.exists, true)
    assert.equal(current.name, 'Bookshop')
    assert.equal(current.sha, SHA)
    assert.deepEqual(current.roles, ANSWERS.roles)
    assert.deepEqual(apply(dir, plan(dir, { ...ANSWERS, ...current })), [])
    assert.equal(read(dir, 'src/architecture/01-introduction-and-goals.md'), 'Our goals.\n')
    assert.match(read(dir, 'AGENTS.md'), /## Our own section/)
    const changed = apply(dir, plan(dir, { ...ANSWERS, review: { approvals: 'enforced' } }))
    assert.deepEqual(changed, ['aia.json'])
})

test('the agent skills go into AGENTS.md, and CLAUDE.md only points to them (ADR-77)', (t) => {
    const dir = emptyRepo(t)
    writeFileSync(join(dir, 'CLAUDE.md'), '# Ours\n\nKeep this.\n')
    apply(dir, plan(dir, ANSWERS))
    assert.match(read(dir, 'AGENTS.md'), /## Agent skills/)
    const claude = read(dir, 'CLAUDE.md')
    assert.match(claude, /Keep this\./)
    assert.match(claude, /\[AGENTS\.md\]\(AGENTS\.md\)/)
    assert.doesNotMatch(claude, /## Agent skills/)
    assert.deepEqual(apply(dir, plan(dir, ANSWERS)), [])
})

test('upgrade moves an older agent-skills section from CLAUDE.md to AGENTS.md (ADR-77)', (t) => {
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    const section = read(dir, 'AGENTS.md').match(/<!-- aia:agent-skills -->[\s\S]*<!-- \/aia:agent-skills -->/)[0]
    writeFileSync(join(dir, 'CLAUDE.md'), `# Ours\n\n${section}\n`)
    rmSync(join(dir, 'AGENTS.md'))
    upgrade(dir, { version: '0.2.0', sha: SHA })
    assert.match(read(dir, 'AGENTS.md'), /## Agent skills/)
    assert.doesNotMatch(read(dir, 'CLAUDE.md'), /## Agent skills/)
    assert.match(read(dir, 'CLAUDE.md'), /AGENTS\.md/)
})

test('upgrade does not bring back an agent pin the instance deleted (ADR-77)', (t) => {
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    rmSync(join(dir, '.claude', 'settings.json'))
    const written = upgrade(dir, { version: '0.2.0', sha: SHA })
    assert.ok(!written.includes('.claude/settings.json'))
    assert.equal(existsSync(join(dir, '.claude', 'settings.json')), false)
})

test('changing the settings of an instance does not bring back an agent pin it deleted (ADR-77)', (t) => {
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    rmSync(join(dir, '.claude', 'settings.json'))
    const next = { ...ANSWERS, roles: { ...ANSWERS.roles, lead_architect: 'next-lead' } }
    const written = apply(dir, plan(dir, next))
    assert.ok(!written.includes('.claude/settings.json'))
    assert.equal(existsSync(join(dir, '.claude', 'settings.json')), false)
    assert.equal(JSON.parse(read(dir, 'aia.json')).roles.lead_architect, 'next-lead')
})

test('bootstrap stops at a workflow it does not manage', (t) => {
    const dir = emptyRepo(t)
    mkdirSync(join(dir, '.github/workflows'), { recursive: true })
    writeFileSync(join(dir, '.github/workflows/ci.yml'), 'name: ci\n')
    assert.deepEqual(foreignWorkflows(dir), ['ci.yml'])
})

test('an upgrade moves the three pins together and never downgrades', (t) => {
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    const sha = '2'.repeat(40)
    const written = upgrade(dir, { version: '0.2.9', sha })
    assert.deepEqual(written.sort(), ['.claude/settings.json', '.github/workflows/aia-main.yml', '.github/workflows/aia-notify.yml', '.github/workflows/aia-pr.yml', 'aia.json'])
    assert.equal(JSON.parse(read(dir, 'aia.json')).methodology, '0.2.9')
    for (const w of ['aia-pr', 'aia-main', 'aia-notify']) assert.match(read(dir, `.github/workflows/${w}.yml`), new RegExp(`@${sha} # v0.2.9`))
    assert.equal(JSON.parse(read(dir, '.claude/settings.json')).extraKnownMarketplaces.aia.source.ref, 'v0.2.9')
    assert.throws(() => upgrade(dir, { version: '0.2.1', sha }), /older than the pinned/)
})

test('the challenge labels and issue form are part of bootstrap, and an upgrade writes the form (ADR-76)', (t) => {
    assert.ok(['aia:challenge', 'aia:challenged'].every((n) => bootstrapLabels({}).some((l) => l.name === n)))
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    rmSync(join(dir, '.github/ISSUE_TEMPLATE/aia-challenge.yml'))
    const written = upgrade(dir, { version: '0.2.9', sha: '3'.repeat(40) })
    assert.ok(written.includes('.github/ISSUE_TEMPLATE/aia-challenge.yml'))
    assert.match(read(dir, '.github/ISSUE_TEMPLATE/aia-challenge.yml'), /Challenges: #/)
})

test('upgrade writes the approval triggers into an older aia-pr stub (ADR-93)', (t) => {
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    const stub = join(dir, '.github', 'workflows', 'aia-pr.yml')
    writeFileSync(stub, read(dir, '.github/workflows/aia-pr.yml').replace(/  pull_request_review:[\s\S]*?(?=\n\n)/, ''))
    assert.doesNotMatch(read(dir, '.github/workflows/aia-pr.yml'), /pull_request_review/)
    const written = upgrade(dir, { version: '0.2.0', sha: '2'.repeat(40) })
    assert.ok(written.includes('.github/workflows/aia-pr.yml'))
    const text = read(dir, '.github/workflows/aia-pr.yml')
    assert.match(text, /pull_request_review:/)
    assert.match(text, /issue_comment:/)
    assert.match(text, /@2{40} # v0\.2\.0/)
})

test('a plan says what it would change, and which issue-form options it adds or removes (#99)', (t) => {
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    assert.deepEqual(pending(dir, plan(dir, ANSWERS)), [], 'nothing pending after apply')
    const next = { ...ANSWERS, roles: { ...ANSWERS.roles, disciplines: { ...(ANSWERS.roles.disciplines ?? {}), accessibility: ['someone'] } } }
    const changing = pending(dir, plan(dir, next))
    const form = changing.find((f) => f.path === '.github/ISSUE_TEMPLATE/aia-question.yml')
    assert.ok(form, 'the question form changes')
    assert.deepEqual(formChanges(read(dir, form.path), form.content), ['Discipline: adds "accessibility"'])
    assert.deepEqual(formChanges(form.content, read(dir, form.path)), ['Discipline: removes "accessibility"'])
    assert.equal(formChanges('not: [yaml', form.content).length, 2, 'an unreadable form counts as empty: both dropdowns are new')
})

test('labels --apply creates the missing, updates the changed, never deletes, and is idempotent (#99)', () => {
    const state = [{ name: 'needs-triage', color: '000000', description: 'old' }, { name: 'custom', color: 'ffffff', description: '' }]
    const gh = {
        listLabels: () => state.map((l) => ({ ...l })),
        createLabel: (l) => state.push({ ...l }),
        updateLabel: (name, l) => Object.assign(state.find((x) => x.name === name), l)
    }
    const wanted = bootstrapLabels({ disciplines: { privacy: [] } })
    assert.deepEqual(applyLabels(gh, wanted, { dryRun: true }).slice(0, 1), ['update needs-triage'])
    assert.equal(state.length, 2, 'a dry run changes nothing')
    const log = applyLabels(gh, wanted)
    assert.equal(log.filter((l) => l.startsWith('create')).length, wanted.length - 1)
    assert.ok(log.includes('create discipline::privacy'))
    assert.ok(state.some((l) => l.name === 'custom'), 'never deletes')
    assert.deepEqual(applyLabels(gh, wanted), [], 'a second run changes nothing')
})

test('review.enforce is rewritten as review.approvals, by apply and by upgrade (ADR-120)', (t) => {
    assert.deepEqual(migrateReview({ review: { enforce: true, lead_self_approval: false } }).review, { approvals: 'enforced', lead_self_approval: false })
    assert.deepEqual(migrateReview({ review: { enforce: false } }).review, { approvals: 'notification' })
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    const config = JSON.parse(read(dir, 'aia.json'))
    writeFileSync(join(dir, 'aia.json'), JSON.stringify({ ...config, review: { enforce: true } }, null, 2) + '\n')
    upgrade(dir, { version: '9.9.9', sha: SHA })
    assert.deepEqual(JSON.parse(read(dir, 'aia.json')).review, { approvals: 'enforced' })
    writeFileSync(join(dir, 'aia.json'), JSON.stringify({ ...config, review: { enforce: false } }, null, 2) + '\n')
    assert.equal(currentAnswers(dir).review.approvals, 'notification')
    apply(dir, plan(dir, { ...ANSWERS, ...currentAnswers(dir) }))
    assert.deepEqual(JSON.parse(read(dir, 'aia.json')).review, { approvals: 'notification' })
})

test('the brand folder is the "brand" of aia.json: src/brand by default, honoured when set, and followed on upgrade', async (t) => {
    const { loadBrand } = await import('../src/render/brand.mjs')
    const { brandDir } = await import('../src/project.mjs')
    const fresh = emptyRepo(t)
    apply(fresh, plan(fresh, ANSWERS))
    assert.equal(JSON.parse(read(fresh, 'aia.json')).brand, 'src/brand')
    assert.ok(existsSync(join(fresh, 'src/brand/brand.json')))

    const custom = emptyRepo(t)
    apply(custom, plan(custom, { ...ANSWERS, brand: 'branding', brandOverrides: { colours: { primary: '#123456' } } }))
    assert.equal(JSON.parse(read(custom, 'aia.json')).brand, 'branding')
    assert.ok(existsSync(join(custom, 'branding/brand.json')) && !existsSync(join(custom, 'src/brand')))
    assert.equal(loadBrand(custom).colours.primary, '#123456', 'the renderer reads the configured folder')
    assert.equal(currentAnswers(custom).brandOverrides.colours.primary, '#123456', 'so does the interview')

    const old = emptyRepo(t)
    apply(old, plan(old, ANSWERS))
    const config = JSON.parse(read(old, 'aia.json'))
    writeFileSync(join(old, 'aia.json'), JSON.stringify({ ...config, brand: 'docs/brand' }, null, 2) + '\n')
    mkdirSync(join(old, 'docs'))
    for (const [from, to] of [['src/brand', 'docs/brand'], ['drafted/model', 'docs/model']]) {
        mkdirSync(join(old, to), { recursive: true })
        writeFileSync(join(old, to, '.keep'), '')
        rmSync(join(old, from), { recursive: true, force: true })
    }
    rmSync(join(old, 'drafted'), { recursive: true, force: true })
    upgrade(old, { version: '0.2.0', sha: SHA })
    assert.equal(JSON.parse(read(old, 'aia.json')).brand, 'src/brand', 'the key follows the moved folder')
    assert.equal(brandDir(old), 'src/brand')
})

test('a brand folder outside the repository is a malformed aia.json', (t) => {
    const dir = emptyRepo(t)
    apply(dir, plan(dir, ANSWERS))
    for (const bad of ['../elsewhere', '/etc/brand']) {
        writeFileSync(join(dir, 'aia.json'), JSON.stringify({ ...JSON.parse(read(dir, 'aia.json')), brand: bad }, null, 2) + '\n')
        assert.ok(verify(dir, { validateWithCalm: false }).findings.some((f) => f.code === 'AIA-E015' && /"brand" must be a relative path/.test(f.message)), bad)
    }
})
