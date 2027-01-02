// aia label propose <kind>::<slug> [--project <dir>] [--repo owner/name]
// Create a proposed taxonomy label in the brand's colour, as /aia:discover needs when it charts (ADR-10).
import { takeProject } from '../project.mjs'
import { defaultRepo } from '../git.mjs'
import { loadBrand } from '../render/brand.mjs'
import { github } from '../platform/github.mjs'
import { propose, proposedLabel } from '../label.mjs'

export const usage = `aia label propose <kind>::<slug> [--project <dir>] [--repo owner/name]

  Create the label for an element not yet in the model, in the colour labelColours.proposed of brand.json, with the
  description the build recognises when it adopts it. Leaves an existing label unchanged.`

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    const [cmd, name, ...opts] = rest
    if (cmd !== 'propose' || !name) {
        console.error(usage)
        return 2
    }
    const i = opts.indexOf('--repo')
    const repo = i >= 0 ? opts[i + 1] : defaultRepo(project)
    if (!repo) {
        console.error('aia label: no repository (pass --repo or add a GitHub origin remote)')
        return 2
    }
    const { label, error } = proposedLabel(name, loadBrand(project).labelColours)
    if (error) {
        console.error(`aia label: ${error}`)
        return 2
    }
    console.log(propose(github(repo), label))
    return 0
}
