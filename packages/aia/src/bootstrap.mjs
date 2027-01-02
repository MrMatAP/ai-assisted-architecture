// aia bootstrap (ADR-23): the files of an instance, written from the interview's answers. /aia:bootstrap asks the
// questions; this writes only its own files, and running it again with the same answers changes nothing.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import { SECTIONS, narrativeFile } from './arc42.mjs'
import { stringify } from './json.mjs'
import { migrateLayout, movedPath } from './layout.mjs'
import { brandDir, SCHEMA } from './project.mjs'
import { slug } from './structure.mjs'

export const METHODOLOGY_REPO = 'MrMatAP/ai-assisted-architecture'
export const MARKER = '# managed by aia-bootstrap'
const TEMPLATES = fileURLToPath(new URL('../templates/', import.meta.url))
const SECTION_START = '<!-- aia:agent-skills -->'
const SECTION_END = '<!-- /aia:agent-skills -->'

// The arc42 prompt for each section, kept as a comment in its narrative.
const PROMPTS = {
    1: 'Describe the relevant requirements and the driving forces: the essential features, the top three to five quality goals, and the stakeholders with their expectations.',
    2: 'Any requirement that constrains the design: technical, organisational and political constraints, and conventions. Architecture-wide controls follow from the model.',
    3: 'Delimit the system from its communication partners. The context diagram and the partner table follow from the model; explain the business context here.',
    4: 'A short summary of the fundamental decisions and solution strategies that shape the architecture. Name the ADRs (ADR-n) behind them.',
    5: 'The static decomposition into building blocks. The overview and the black-box table follow from the model; explain the rationale here.',
    6: 'The behaviour of the building blocks as runtime scenarios. Every flow of the model is drawn below.',
    7: 'The technical infrastructure and the mapping of building blocks onto it. The deployment view follows from deployed-in relationships.',
    8: 'Overall principles and solution ideas relevant across several parts of the system. Controls and discipline labels follow from the model.',
    9: 'The ADR index follows from the ADRs. Add context that spans decisions here, if any.',
    10: 'Quality requirements as scenarios. Flow budgets follow from the flow specs.',
    11: 'Known technical risks and technical debt, ordered by priority. Open deferrals follow from src/deferrals.yml.',
    12: 'The glossary follows from GLOSSARY.md.'
}

export const DEFAULTS = {
    version: '0.1',
    brand: 'src/brand',
    roles: { lead_architect: null, disciplines: {} },
    runtime_defaults: { ops_team: null, ops_head: null, hotline: null },
    build: { auto_merge: true },
    review: { approvals: 'notification' },
    labels: { proposed_stale_days: 5 },
    verify: { ai_advice_in_ci: false },
    feedback: { repository: METHODOLOGY_REPO }
}

const LABELS = [
    { name: 'needs-triage', color: 'd876e3', description: 'Needs triage' },
    { name: 'needs-info', color: 'fbca04', description: 'Waiting for more information' },
    { name: 'ready-for-agent', color: '0e8a16', description: 'Ready for an agent to pick up' },
    { name: 'ready-for-human', color: '1d76db', description: 'Ready for a human to pick up' },
    { name: 'wontfix', color: 'ffffff', description: 'Will not be worked on' },
    { name: 'wayfinder:map', color: '5319e7', description: 'A wayfinder map' },
    { name: 'wayfinder:research', color: 'c5def5', description: 'Wayfinder ticket: research' },
    { name: 'wayfinder:prototype', color: 'c5def5', description: 'Wayfinder ticket: prototype' },
    { name: 'wayfinder:grilling', color: 'c5def5', description: 'Wayfinder ticket: grilling' },
    { name: 'wayfinder:task', color: 'c5def5', description: 'Wayfinder ticket: task' },
    { name: 'aia:on-issue', color: 'bfdadc', description: 'Grilling happens in the comments of this issue' },
    { name: 'aia:after-handoff', color: 'bfdadc', description: 'May stay open past hand-off (lead architect only)' },
    { name: 'aia:challenge', color: 'd93f0b', description: 'Challenges an engineering spec (ADR-76)' },
    { name: 'aia:challenged', color: 'd93f0b', description: 'An open challenge names this engineering spec (kept current by aia-notify and the build)' }
]

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
function merge(a, b) {
    if (!isObject(a) || !isObject(b)) return b === undefined ? a : b
    const out = { ...a }
    for (const [k, v] of Object.entries(b)) out[k] = isObject(v) && isObject(a[k]) && k !== 'disciplines' ? merge(a[k], v) : v
    return out
}
const readJson = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null)
const json = (v) => JSON.stringify(v, null, 2) + '\n'

/** x.y.z compared numerically; negative when a < b. */
export function compareVersions(a, b) {
    const pa = String(a).split('.').map(Number)
    const pb = String(b).split('.').map(Number)
    for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0)
    return 0
}

/** Workflows in .github/workflows that bootstrap does not manage; bootstrap stops when there are any. */
export function foreignWorkflows(root) {
    const dir = join(root, '.github', 'workflows')
    if (!existsSync(dir)) return []
    return readdirSync(dir)
        .filter((f) => /\.ya?ml$/.test(f))
        .filter((f) => !readFileSync(join(dir, f), 'utf8').includes(MARKER))
        .sort()
}

/** review.enforce becomes review.approvals (ADR-120): true is enforced, false notification. */
export function migrateReview(config) {
    if (!config?.review || config.review.enforce === undefined) return config
    const { enforce, ...rest } = config.review
    return { ...config, review: { approvals: rest.approvals ?? (enforce === true ? 'enforced' : 'notification'), ...rest } }
}

/** The current configuration, for the interview's defaults. */
export function currentAnswers(root) {
    const config = migrateReview(readJson(join(root, 'aia.json')))
    const header = readJson(join(root, 'drafted', 'model', 'architecture.json'))
    const brand = readJson(join(root, brandDir(root, config), 'brand.json'))
    return {
        exists: Boolean(config),
        name: header?.name ?? null,
        description: header?.description ?? null,
        ...merge(DEFAULTS, config ?? {}),
        sha: pinnedSha(root),
        brandOverrides: brand ?? {}
    }
}

function pinnedSha(root) {
    const stub = join(root, '.github', 'workflows', 'aia-pr.yml')
    return existsSync(stub) ? (/@([0-9a-f]{40}) #/.exec(readFileSync(stub, 'utf8'))?.[1] ?? null) : null
}

function stub(name, sha, version) {
    return readFileSync(join(TEMPLATES, 'workflows', name), 'utf8').replace('__AIA_SHA__', sha).replace('__AIA_VERSION__', `v${version}`)
}

function settings(existing, version) {
    const s = existing ?? {}
    return {
        ...s,
        extraKnownMarketplaces: {
            ...(s.extraKnownMarketplaces ?? {}),
            aia: { source: { source: 'github', repo: METHODOLOGY_REPO, ref: `v${version}`, sparsePaths: ['.claude-plugin', 'plugins'] }, autoUpdate: false }
        },
        enabledPlugins: { ...(s.enabledPlugins ?? {}), 'aia@aia': true }
    }
}

/** The issue form: a question with dropdowns for the discipline and the existing component and flow labels (ADR-11). */
function issueForm(disciplines, elementLabels) {
    const options = (list) => list.map((o) => `        - ${JSON.stringify(o)}`).join('\n')
    return `${MARKER}: regenerated when the roster or the model changes
name: Architecture question
description: A question or proposal for the architecture; it becomes a decision through grilling.
labels: [ needs-triage ]
body:
  - type: textarea
    id: question
    attributes:
      label: Question
      description: What needs deciding, and why now?
    validations:
      required: true
  - type: dropdown
    id: discipline
    attributes:
      label: Discipline
      description: The discipline most concerned, if any; its experts are consulted.
      options:
${options(['none', ...disciplines])}
  - type: dropdown
    id: element
    attributes:
      label: Component or flow
      description: The part of the architecture it concerns. Pick "new" to propose one.
      multiple: true
      options:
${options(['new (propose a label)', ...elementLabels])}
`
}

/** The issue form for a challenge of an engineering spec (ADR-76). */
function challengeForm() {
    return `${MARKER}: regenerated by /aia:bootstrap
name: Challenge an engineering spec
description: An engineering spec is unclear, contradictory or wrong; the challenge goes through grilling like any question.
labels: [ aia:challenge, needs-triage ]
body:
  - type: textarea
    id: spec
    attributes:
      label: Spec issue
      description: The engineering spec issue or issues you challenge, one "Challenges: #n" line.
      value: "Challenges: #"
    validations:
      required: true
  - type: textarea
    id: why
    attributes:
      label: Why
      description: What is unclear, contradictory or wrong, and what you propose.
    validations:
      required: true
`
}

function narrative(s) {
    return `<!-- arc42 §${s.n} ${s.title}: ${PROMPTS[s.n]} -->\n`
}

/**
 * Plan every file bootstrap owns, from the answers. Returns [path, content] for files to write, and mode
 * 'create' (only when missing) or 'own' (kept in step).
 */
export function plan(root, answers, { elementLabels = [] } = {}) {
    const config = migrateReview(readJson(join(root, 'aia.json')))
    answers = migrateReview(answers)
    const next = merge(merge(DEFAULTS, config ?? {}), {
        version: answers.version,
        methodology: answers.methodology,
        // The brand folder chosen in the interview, else the configured one; a path of the layout before ADR-106
        // follows the move.
        brand: ((b) => movedPath(b) ?? b)(answers.brand ?? config?.brand ?? DEFAULTS.brand),
        roles: answers.roles,
        runtime_defaults: answers.runtime_defaults,
        build: answers.build,
        review: answers.review,
        labels: answers.labels,
        verify: answers.verify,
        feedback: answers.feedback
    })
    const ordered = { version: next.version, methodology: next.methodology, ...next }
    const files = []
    const own = (path, content) => files.push({ path, content, mode: 'own' })
    const create = (path, content) => files.push({ path, content, mode: 'create' })
    own('aia.json', json(ordered))

    const header = { $schema: SCHEMA, 'unique-id': slug(answers.name), name: answers.name, description: answers.description }
    const existingHeader = readJson(join(root, 'drafted', 'model', 'architecture.json'))
    own('drafted/model/architecture.json', stringify(existingHeader ? { ...existingHeader, name: answers.name, description: answers.description } : header))
    for (const d of ['drafted/model/nodes', 'drafted/model/relationships', 'drafted/model/flows', 'drafted/adr', 'drafted/specs/components', 'drafted/specs/flows', 'drafted/views', 'src/architecture/assets']) {
        if (!existsSync(join(root, d)) || !readdirSync(join(root, d)).length) create(`${d}/.gitkeep`, '')
    }
    for (const s of SECTIONS) create(narrativeFile(s), narrative(s))
    create('GLOSSARY.md', `# Glossary\n\n<!-- Terms of ${answers.name}, one per entry: **Term**: definition. -->\n`)
    const brandFolder = brandDir(root, next)
    const brand = merge(readJson(join(root, brandFolder, 'brand.json')) ?? {}, answers.brandOverrides ?? {})
    own(`${brandFolder}/brand.json`, json(brand))

    for (const w of ['aia-pr.yml', 'aia-main.yml', 'aia-notify.yml']) own(`.github/workflows/${w}`, stub(w, answers.sha, answers.methodology))
    own('.github/ISSUE_TEMPLATE/aia-question.yml', issueForm(Object.keys(next.roles?.disciplines ?? {}).sort(), elementLabels))
    own('.github/ISSUE_TEMPLATE/aia-challenge.yml', challengeForm())
    // A new instance gets the Claude Code pin; an existing one keeps it only if present: it may delete the pins of an
    // agent it does not use (ADR-77).
    const claudePin = readJson(join(root, '.claude', 'settings.json'))
    if (!config || claudePin) own('.claude/settings.json', json(settings(claudePin, answers.methodology)))

    const ignore = existsSync(join(root, '.gitignore')) ? readFileSync(join(root, '.gitignore'), 'utf8') : ''
    const missing = ['build/'].filter((l) => !ignore.split('\n').includes(l))
    if (missing.length) own('.gitignore', `${ignore}${ignore && !ignore.endsWith('\n') ? '\n' : ''}${missing.join('\n')}\n`)

    for (const f of ['issue-tracker.md', 'triage-labels.md', 'domain.md']) create(`.aia/agents/${f}`, readFileSync(join(TEMPLATES, 'agents', f), 'utf8'))
    for (const f of agentInstructions(root)) own(f.path, f.content)
    return files
}

const POINTER = 'The skills of the AI-Assisted Architecture methodology are configured in [AGENTS.md](AGENTS.md).'

/** The "Agent skills" section in AGENTS.md, and in CLAUDE.md, when there is one, a pointer to it (ADR-77). */
export function agentInstructions(root) {
    const section = `${SECTION_START}\n${readFileSync(join(TEMPLATES, 'agent-skills.md'), 'utf8').trim()}\n${SECTION_END}`
    const re = new RegExp(`${SECTION_START}[\\s\\S]*?${SECTION_END}`)
    const read = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : null)
    const agents = read('AGENTS.md') ?? '# Agents\n'
    const files = [{ path: 'AGENTS.md', content: re.test(agents) ? agents.replace(re, section) : `${agents.trimEnd()}\n\n${section}\n` }]
    const claude = read('CLAUDE.md')
    if (claude !== null) {
        const pointer = `${SECTION_START}\n${POINTER}\n${SECTION_END}`
        files.push({ path: 'CLAUDE.md', content: re.test(claude) ? claude.replace(re, pointer) : `${claude.trimEnd()}\n\n${pointer}\n` })
    }
    return files
}

/** The files a plan would change, without writing: the same test apply uses. */
export function pending(root, files) {
    return files.filter((f) => {
        const file = join(root, f.path)
        if (f.mode === 'create' && existsSync(file)) return false
        return !(existsSync(file) && readFileSync(file, 'utf8') === f.content)
    })
}

/**
 * What a change to an issue form does to its dropdowns, in words, so that bootstrap never rewrites a form silently
 * (#99): one line per dropdown whose options change.
 */
export function formChanges(before, after) {
    const dropdowns = (text) => {
        try {
            return new Map((parse(text ?? '')?.body ?? []).filter((b) => b.type === 'dropdown').map((b) => [b.attributes?.label ?? b.id, b.attributes?.options ?? []]))
        } catch {
            return new Map()
        }
    }
    const a = dropdowns(before)
    const b = dropdowns(after)
    const lines = []
    for (const [label, opts] of b) {
        const old = a.get(label) ?? []
        const added = opts.filter((o) => !old.includes(o))
        const removed = old.filter((o) => !opts.includes(o))
        const parts = [added.length && `adds ${added.map((o) => `"${o}"`).join(', ')}`, removed.length && `removes ${removed.map((o) => `"${o}"`).join(', ')}`].filter(Boolean)
        if (parts.length) lines.push(`${label}: ${parts.join('; ')}`)
    }
    return lines
}

/**
 * Bring the repository's labels in line with the ones bootstrap needs (#99): create the missing, update colour and
 * description where they differ, never delete. Returns what it did, or would do with dryRun.
 */
export function applyLabels(gh, wanted, { dryRun = false } = {}) {
    const have = new Map(gh.listLabels().map((l) => [l.name.toLowerCase(), l]))
    const log = []
    for (const l of wanted) {
        const h = have.get(l.name.toLowerCase())
        if (!h) {
            if (!dryRun) gh.createLabel(l)
            log.push(`create ${l.name}`)
        } else if (h.color?.toLowerCase() !== l.color.toLowerCase() || (h.description ?? '') !== l.description) {
            if (!dryRun) gh.updateLabel(h.name, l)
            log.push(`update ${l.name}`)
        }
    }
    return log
}

/** Write a plan; returns the paths written. */
export function apply(root, files) {
    const written = []
    for (const f of files) {
        const file = join(root, f.path)
        if (f.mode === 'create' && existsSync(file)) continue
        if (existsSync(file) && readFileSync(file, 'utf8') === f.content) continue
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, f.content)
        written.push(f.path)
    }
    return written
}

/** Labels bootstrap creates: triage, wayfinder, the aia: labels, and one per discipline on the roster. */
export function bootstrapLabels(roles, colours = {}) {
    return [
        ...LABELS,
        ...Object.keys(roles?.disciplines ?? {})
            .sort()
            .map((d) => ({ name: `discipline::${d}`, color: colours.discipline ?? '1a7f37', description: `Discipline: ${d}` }))
    ]
}

/** Move the three pins together (ADR-23): methodology in aia.json, the stubs' commit hash, the marketplace ref. */
export function upgrade(root, { version, sha }) {
    const config = readJson(join(root, 'aia.json'))
    if (!config) throw new Error('not an instance: aia.json is missing')
    if (config.methodology && compareVersions(version, config.methodology) < 0) {
        throw new Error(`v${version} is older than the pinned methodology v${config.methodology}; bootstrap does not downgrade`)
    }
    // The layout of ADR-106 first, so every file below is written where the new release reads it.
    const moved = migrateLayout(root)
    // A brand folder of the old layout moved with the rest, so the key follows it.
    const brand = config.brand && movedPath(config.brand) ? { brand: movedPath(config.brand) } : {}
    const files = [{ path: 'aia.json', content: json({ ...migrateReview(config), ...brand, methodology: version }), mode: 'own' }]
    for (const w of ['aia-pr.yml', 'aia-main.yml', 'aia-notify.yml']) files.push({ path: `.github/workflows/${w}`, content: stub(w, sha, version), mode: 'own' })
    files.push({ path: '.github/ISSUE_TEMPLATE/aia-challenge.yml', content: challengeForm(), mode: 'own' })
    const claudePin = readJson(join(root, '.claude', 'settings.json'))
    if (claudePin) files.push({ path: '.claude/settings.json', content: json(settings(claudePin, version)), mode: 'own' })
    for (const f of agentInstructions(root)) files.push({ ...f, mode: 'own' })
    return [...moved.map(([from, to]) => `${from} → ${to}`), ...apply(root, files)]
}
