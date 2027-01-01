// The Markdown report of aia verify, used locally and as the pull request comment (ADR-7).
const ICON = { error: '❌', warning: '⚠️', advice: '💡' }

function line(f) {
    const notes = []
    if (f.onBase) notes.push('already on main')
    if (f.deferred) notes.push(`deferred to #${f.deferred.issue}`)
    if (f.severity === 'error') notes.push(f.deferrable ? 'deferrable' : 'not deferrable')
    const where = f.file ? ` (\`${f.file}\`)` : ''
    return `- ${ICON[f.severity] ?? ''} **${f.code}** ${f.message}${where}${notes.length ? ` — ${notes.join(', ')}` : ''}`
}

/** Whether the GitHub checks ran, against what, or why not (#95). */
export function githubLine(gh) {
    if (!gh) return null
    if (!gh.ran) return `GitHub checks skipped: ${gh.reason.replace(/^GitHub checks skipped: /, '')}.`
    const against = gh.repo ? `\`${gh.repo}\`` : 'recorded data'
    return gh.pr
        ? `GitHub checks ran against ${against}, pull request #${gh.pr}.`
        : `GitHub checks ran against ${against}, with no pull request: the tickets of the changed ADRs count as closed, and no approvals are read.`
}

export function markdown(result) {
    const { summary, findings, base } = result
    const out = ['## aia verify', '']
    out.push(
        summary.errors
            ? `**${summary.errors} error${summary.errors === 1 ? '' : 's'}** to resolve or defer before merging; ${summary.warnings} warning${summary.warnings === 1 ? '' : 's'}.`
            : `No errors; ${summary.warnings} warning${summary.warnings === 1 ? '' : 's'}.`
    )
    if (result.github) out.push('', githubLine(result.github))
    for (const n of result.notices ?? []) out.push('', `> ${n}`)
    if (base) out.push('', `Compared with \`${base.ref}\` (merge base \`${base.mergeBase.slice(0, 7)}\`, ${base.changed} changed file${base.changed === 1 ? '' : 's'}).`)
    for (const sev of ['error', 'warning', 'advice']) {
        const list = findings.filter((f) => f.severity === sev)
        if (!list.length) continue
        out.push('', `### ${{ error: 'Errors', warning: 'Warnings', advice: 'Advice' }[sev]}`, '', ...list.map(line))
    }
    if (result.info?.length) out.push('', '### Information', '', ...result.info.map((i) => `- ℹ️ ${i}`))
    return out.join('\n') + '\n'
}
