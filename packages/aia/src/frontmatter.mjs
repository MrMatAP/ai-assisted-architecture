// Markdown files with YAML front-matter: ADRs (ADR-4) and spec sources (ADR-6).
import { parse } from 'yaml'

/** Split a Markdown text into its front-matter object (or null) and its body. */
export function splitFrontMatter(text) {
    const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
    if (!m) return { data: null, body: text }
    return { data: parse(m[1]) ?? {}, body: text.slice(m[0].length) }
}
