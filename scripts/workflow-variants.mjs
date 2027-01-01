// Generates the role variants of the user guide's workflow diagram from docs/user-guide/assets/workflow.svg.
//
//   node scripts/workflow-variants.mjs           write workflow-<role>.svg beside workflow.svg
//   node scripts/workflow-variants.mjs --check   exit 1 and list the variants that are out of step
//
// Each variant is a copy of workflow.svg with the role's step groups (<g id="s-…">) at full opacity and the others
// dimmed, and the footnote's skill names (<tspan id="fn-…">) emphasised or dimmed. Edit workflow.svg, then run this.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ASSETS = join(dirname(dirname(fileURLToPath(import.meta.url))), 'docs/user-guide/assets')
const FOOTNOTE = ['fn-fix', 'fn-bump', 'fn-boot']

const VARIANTS = {
    participant: {
        title: 'A participant in the workflow',
        subtitle: 'Highlighted: the steps every participant takes',
        steps: ['s-issue', 's-claim', 's-resolution', 's-unclaim', 's-start', 's-verify', 's-merge', 's-dpr'],
        footnote: ['fn-fix'],
        desc: 'opening an issue, claiming and grilling a ticket with /aia:discover, the resolution comment, /aia:unclaim, '
            + '/aia:start, /aia:verify, /aia:preview and /aia:catchup, /aia:merge, the decision pull request and /aia:fix',
    },
    'lead-architect': {
        title: 'The lead architect in the workflow',
        subtitle: "Highlighted: the lead architect's own steps, beside those of all participants",
        steps: ['s-map', 's-issue', 's-dpr', 's-bpr', 's-handoff', 's-hpr'],
        footnote: ['fn-bump', 'fn-boot'],
        desc: 'charting the root map with /aia:discover, triaging issues opened off the map, the decision pull request as '
            + 'approver and fallback, the build pull request, /aia:handoff, approving the hand-off pull request, '
            + '/aia:version-bump and /aia:bootstrap',
    },
    expert: {
        title: 'An expert in the workflow',
        subtitle: "Highlighted: an expert's own steps, beside those of all participants",
        steps: ['s-issue', 's-claim', 's-resolution', 's-dpr'],
        footnote: [],
        desc: "triaging issues for their discipline, being grilled on their discipline's topics, confirming the "
            + 'resolution comment and approving the decision pull request for their discipline',
    },
    engineer: {
        title: 'An engineer in the workflow',
        subtitle: "Highlighted: an engineer's own steps, beside those of all participants",
        steps: ['s-engspec', 's-issue', 's-feedback', 's-dpr'],
        footnote: [],
        desc: 'receiving the engineering spec, opening an issue with a question or a challenge (aia:challenge) as '
            + 'feedback into Discovery, and approving the decision pull request that changes their element after hand-off',
    },
}

function replaceOnce(text, from, to) {
    if (!text.includes(from)) throw new Error(`workflow.svg no longer contains: ${from}`)
    return text.replace(from, () => to)
}

export function render(source, v) {
    const groups = [...source.matchAll(/<g id="(s-[a-z]+)">/g)].map((m) => m[1])
    for (const step of v.steps) if (!groups.includes(step)) throw new Error(`workflow.svg has no group ${step}`)
    let s = replaceOnce(source, '<title id="t">The workflow</title>', `<title id="t">${v.title}</title>`)
    s = s.replace(/<desc id="d">[\s\S]*?<\/desc>/, () =>
        `<desc id="d">The workflow diagram with the steps of this role highlighted and the others dimmed. `
        + `Highlighted: ${v.desc}.</desc>`)
    s = replaceOnce(s, 'font-weight="bold" fill="#1f2933">The workflow</text>',
        `font-weight="bold" fill="#1f2933">${v.title}</text>`)
    s = replaceOnce(s, 'fill="#5f6b7a">How the aia skills move a ticket through the four phases</text>',
        `fill="#5f6b7a">${v.subtitle}</text>`)
    for (const g of groups) s = s.replaceAll(`<g id="${g}">`, `<g id="${g}" opacity="${v.steps.includes(g) ? 1 : 0.3}">`)
    for (const t of FOOTNOTE) {
        const on = v.footnote.includes(t)
        s = s.replaceAll(`<tspan id="${t}" `, `<tspan id="${t}" fill="${on ? '#1f2933' : '#5f6b7a'}" `
            + `fill-opacity="${on ? 1 : 0.3}" ${on ? 'font-weight="bold" ' : ''}`)
    }
    return s
}

function variants(assets) {
    const source = readFileSync(join(assets, 'workflow.svg'), 'utf8')
    return Object.entries(VARIANTS).map(([role, v]) => [join(assets, `workflow-${role}.svg`), render(source, v)])
}

/** The variants that differ from what workflow.svg generates, as messages. */
export function check(assets = ASSETS) {
    return variants(assets)
        .filter(([file, out]) => readFileSync(file, 'utf8') !== out)
        .map(([file]) => `out of step: ${file.slice(assets.length + 1)}`)
}

export function write(assets = ASSETS) {
    for (const [file, out] of variants(assets)) writeFileSync(file, out)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    if (process.argv.includes('--check')) {
        const stale = check()
        if (stale.length) {
            console.error(stale.join('\n'))
            process.exit(1)
        }
    } else {
        write()
        console.log(`${Object.keys(VARIANTS).length} variants written under docs/user-guide/assets`)
    }
}
