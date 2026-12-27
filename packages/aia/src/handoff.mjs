// Hand-off (ADR-12) and version bumps (ADR-23): the two small file changes their skills make.
import { parseDocument } from 'yaml'

/**
 * Set owners and handed_off in a spec source's front-matter, keeping everything else as written.
 * @param {string} text the spec source
 * @param {{date: string, engineering: string, runtime?: {ops_team?: string, ops_head?: string, hotline?: string}}} o
 */
export function setHandoff(text, o) {
    const m = /^---\n([\s\S]*?)\n---\n/.exec(text)
    if (!m) throw new Error('the spec source has no front-matter')
    const doc = parseDocument(m[1])
    doc.setIn(['owners', 'engineering'], o.engineering)
    for (const k of ['ops_team', 'ops_head', 'hotline']) if (o.runtime?.[k] !== undefined) doc.setIn(['owners', 'runtime', k], o.runtime[k])
    doc.set('handed_off', o.date)
    return `---\n${doc.toString({ lineWidth: 0 }).trimEnd()}\n---\n${text.slice(m[0].length)}`
}

/** The next major.minor. */
export function bumpVersion(current, part) {
    const [major, minor] = String(current).split('.').map(Number)
    if (!Number.isInteger(major) || !Number.isInteger(minor)) throw new Error(`'${current}' is not a major.minor version`)
    if (part === 'major') return `${major + 1}.0`
    if (part === 'minor') return `${major}.${minor + 1}`
    throw new Error(`bump 'major' or 'minor', not '${part}'`)
}
