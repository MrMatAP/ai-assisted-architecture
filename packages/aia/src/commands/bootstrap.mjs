// aia bootstrap <defaults|apply|labels|upgrade|checklist> [--project <dir>]
// The deterministic half of /aia:bootstrap (ADR-23): the skill asks, this writes.
import { existsSync, readFileSync } from 'node:fs'
import { github } from '../platform/github.mjs'
import { defaultRepo } from '../git.mjs'
import { join } from 'node:path'
import { takeProject } from '../project.mjs'
import { apply, applyLabels, bootstrapLabels, currentAnswers, foreignWorkflows, formChanges, pending, plan, upgrade } from '../bootstrap.mjs'
import { loadInstance } from '../verify/checks.mjs'
import { derivedLabels } from '../structure.mjs'
import { loadBrand } from '../render/brand.mjs'

export const usage = `aia bootstrap <command> [--project <dir>]

  defaults                       print the current configuration as JSON, the interview's defaults
  apply --answers <file.json> [--dry-run]
                                 write the instance's files from the answers; only bootstrap's own files change.
                                 Says what changes in the issue forms; --dry-run writes nothing
  labels [--apply [--repo <owner/name>] [--dry-run]]
                                 print the labels bootstrap needs as JSON (triage, wayfinder, aia:, disciplines);
                                 --apply creates the missing and updates the changed on GitHub, never deletes
  upgrade --to <x.y.z> --sha <commit>
                                 move the three pins to a methodology release; never downgrades
  checklist                      print the repository settings an instance needs (ADR-14)`

export const CHECKLIST = `Repository settings for this instance (bootstrap changes none of them):
- [ ] A ruleset on main: changes through pull requests only; the aia-verify status required, with the branch up to
      date; no force pushes; no deletion.
- [ ] Squash merging only, with "Pull request title and description" as the default commit message; auto-merge
      allowed (for build.auto_merge); head branches deleted automatically.
- [ ] Actions: "Allow GitHub Actions to create and approve pull requests".
- [ ] The lead architect's token can re-run workflows (Actions: write), the fallback when an approval does not start
      the aia-pr check by itself (ADR-93).
- [ ] Every participant installs the plugin once per clone: open the repository in Claude Code and accept the aia
      marketplace and plugin it offers (from .claude/settings.json), or run /plugin install aia@aia.
Mark an item "by convention" where the plan does not support it.`

function elementLabels(root) {
    if (!existsSync(join(root, 'drafted', 'model', 'architecture.json'))) return []
    try {
        const i = loadInstance(root, { validateWithCalm: false })
        return derivedLabels(i.doc, i.classification)
            .map((l) => l.name)
            .filter((n) => /^(component|flow)::/.test(n))
            .sort()
    } catch {
        return []
    }
}

export async function run(args) {
    if (args.includes('--help') || !args.length) {
        console.log(usage)
        return args.length ? 0 : 2
    }
    const { project, rest } = takeProject(args)
    const [cmd, ...opts] = rest
    const opt = (k) => {
        const i = opts.indexOf(k)
        return i >= 0 ? opts[i + 1] : null
    }
    if (cmd === 'defaults') {
        console.log(JSON.stringify({ ...currentAnswers(project), foreignWorkflows: foreignWorkflows(project) }, null, 2))
        return 0
    }
    if (cmd === 'labels') {
        const roles = existsSync(join(project, 'aia.json')) ? JSON.parse(readFileSync(join(project, 'aia.json'), 'utf8')).roles : {}
        const wanted = bootstrapLabels(roles, loadBrand(project).labelColours)
        if (!opts.includes('--apply')) {
            console.log(JSON.stringify(wanted, null, 2))
            return 0
        }
        const repo = opt('--repo') ?? process.env.GITHUB_REPOSITORY ?? defaultRepo(project)
        if (!repo) {
            console.error('aia bootstrap labels --apply: no repository (pass --repo or add a GitHub origin remote)')
            return 2
        }
        const dry = opts.includes('--dry-run')
        const log = applyLabels(github(repo), wanted, { dryRun: dry })
        for (const l of log) console.log(dry ? `would ${l}` : l)
        console.log(`aia bootstrap labels: ${log.length ? `${log.length} label${log.length === 1 ? '' : 's'} ${dry ? 'to change' : 'changed'}` : 'all present'}`)
        return 0
    }
    if (cmd === 'checklist') {
        console.log(CHECKLIST)
        return 0
    }
    const foreign = foreignWorkflows(project)
    if (foreign.length) {
        console.error(`aia bootstrap: .github/workflows holds workflows bootstrap does not manage: ${foreign.join(', ')}. Move them out of the way or mark them, then run again.`)
        return 1
    }
    if (cmd === 'apply') {
        const file = opt('--answers')
        if (!file) {
            console.error(usage)
            return 2
        }
        const answers = JSON.parse(readFileSync(file, 'utf8'))
        for (const k of ['name', 'description', 'methodology', 'sha', 'version']) {
            if (!answers[k]) {
                console.error(`aia bootstrap: the answers need '${k}'`)
                return 2
            }
        }
        if (!/^[0-9a-f]{40}$/.test(answers.sha)) {
            console.error('aia bootstrap: sha must be the full commit hash of the methodology release')
            return 2
        }
        const files = plan(project, answers, { elementLabels: elementLabels(project) })
        const changing = pending(project, files)
        // Say what changes in the issue forms, so no form is rewritten silently (#99).
        for (const f of changing.filter((x) => x.path.startsWith('.github/ISSUE_TEMPLATE/') && existsSync(join(project, x.path)))) {
            for (const c of formChanges(readFileSync(join(project, f.path), 'utf8'), f.content)) console.log(`${f.path}: ${c}`)
        }
        if (opts.includes('--dry-run')) {
            for (const f of changing) console.log(`would write ${f.path}`)
            return 0
        }
        const written = apply(project, files)
        for (const w of written) console.log(w.includes(' → ') ? `moved ${w}` : `wrote ${w}`)
        console.log(`aia bootstrap: ${written.length ? `${written.length} file${written.length === 1 ? '' : 's'} written` : 'nothing to change'}`)
        return 0
    }
    if (cmd === 'upgrade') {
        const to = opt('--to')?.replace(/^v/, '')
        const sha = opt('--sha')
        if (!/^\d+\.\d+\.\d+$/.test(to ?? '') || !/^[0-9a-f]{40}$/.test(sha ?? '')) {
            console.error('aia bootstrap upgrade: --to x.y.z and --sha <full commit hash> are required')
            return 2
        }
        try {
            const written = upgrade(project, { version: to, sha })
            for (const w of written) console.log(w.includes(' → ') ? `moved ${w}` : `wrote ${w}`)
            console.log(`aia bootstrap: pinned to v${to}`)
            return 0
        } catch (e) {
            console.error(`aia bootstrap: ${e.message}`)
            return 1
        }
    }
    console.error(`aia bootstrap: unknown command '${cmd}'\n\n${usage}`)
    return 2
}
