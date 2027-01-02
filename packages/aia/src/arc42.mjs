// The twelve Arc42 sections and their generated blocks (ADR-13). Block names are what <!-- aia:<block> --> places.
export const SECTIONS = [
    { n: 1, slug: 'introduction-and-goals', title: 'Introduction and Goals', blocks: [] },
    { n: 2, slug: 'constraints', title: 'Constraints', blocks: ['controls'] },
    { n: 3, slug: 'context-and-scope', title: 'Context and Scope', blocks: ['context-diagram', 'partner-table'] },
    { n: 4, slug: 'solution-strategy', title: 'Solution Strategy', blocks: ['adr-links'] },
    {
        n: 5,
        slug: 'building-block-view',
        title: 'Building Block View',
        blocks: ['building-block-diagram', 'black-box-table']
    },
    { n: 6, slug: 'runtime-view', title: 'Runtime View', blocks: ['flows'] },
    { n: 7, slug: 'deployment-view', title: 'Deployment View', blocks: ['deployment-diagram', 'deployment-table'] },
    { n: 8, slug: 'crosscutting-concepts', title: 'Crosscutting Concepts', blocks: ['crosscutting-table'] },
    { n: 9, slug: 'architecture-decisions', title: 'Architecture Decisions', blocks: ['adr-index'] },
    { n: 10, slug: 'quality-requirements', title: 'Quality Requirements', blocks: ['quality-scenarios'] },
    { n: 11, slug: 'risks-and-technical-debt', title: 'Risks and Technical Debt', blocks: ['deferrals'] },
    { n: 12, slug: 'glossary', title: 'Glossary', blocks: ['glossary'] }
]

/** The narrative file of a section, relative to the instance root. */
export const sectionName = (s) => `${String(s.n).padStart(2, '0')}-${s.slug}.md`
/** The narrative source of a section, relative to the instance root (ADR-106). */
export const narrativeFile = (s) => `src/architecture/${sectionName(s)}`
/** The rendered section, relative to generated/ (ADR-106). */
export const outputFile = (s) => `architecture/${sectionName(s)}`

export const BLOCKS = new Set(SECTIONS.flatMap((s) => s.blocks))

/** Every <!-- aia:... --> directive in a text, with its line number. */
export function directives(text) {
    const found = []
    const re = /<!--\s*aia:([a-z0-9-]+)(?:\s+([^\s>]+))?\s*-->/g
    for (const m of text.matchAll(re)) {
        found.push({ name: m[1], arg: m[2] ?? null, line: text.slice(0, m.index).split('\n').length })
    }
    return found
}
