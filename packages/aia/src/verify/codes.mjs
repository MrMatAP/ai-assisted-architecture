// Finding codes (ADR-7). Codes are stable: never reuse or renumber one. docs/findings.md is generated from this list.
export const CODES = {
    'AIA-E001': { severity: 'error', deferrable: false, adr: 'ADR-5', title: 'The model does not assemble or does not validate with the CALM CLI' },
    'AIA-E002': { severity: 'error', deferrable: false, adr: 'ADR-8', title: 'Outputs under generated/ edited on a branch other than integration/*' },
    'AIA-E003': { severity: 'error', deferrable: false, adr: 'ADR-3', title: 'A structural change to the model without an ADR in the same change' },
    'AIA-E004': { severity: 'error', deferrable: false, adr: 'ADR-10', title: 'An internal node that does not belong to exactly one component' },
    'AIA-E005': { severity: 'error', deferrable: false, adr: 'ADR-10', title: 'A derived label name that is not unique or longer than 50 characters' },
    'AIA-E006': { severity: 'error', deferrable: true, adr: 'ADR-3', title: 'An ADR names an element that does not exist and that no ADR removes' },
    'AIA-E007': { severity: 'error', deferrable: true, adr: 'ADR-5', title: 'A fragment not named after its kebab-case unique-id, or not in canonical form' },
    'AIA-E008': { severity: 'error', deferrable: true, adr: 'ADR-6', title: 'A component or flow without a spec source' },
    'AIA-E009': { severity: 'error', deferrable: true, adr: 'ADR-6', title: 'A spec trace that does not resolve' },
    'AIA-E010': { severity: 'error', deferrable: true, adr: 'ADR-23', title: "version in aia.json lower than the latest release's major.minor" },
    'AIA-E011': { severity: 'error', deferrable: true, adr: 'ADR-9', title: 'A discipline that is not on the roster in aia.json' },
    'AIA-E012': { severity: 'error', deferrable: true, adr: 'ADR-13', title: 'An unknown aia: directive, or a directive naming a view that does not exist' },
    'AIA-E013': { severity: 'error', deferrable: true, adr: 'ADR-13', title: 'A view naming an element that does not exist' },
    'AIA-E014': { severity: 'error', deferrable: false, adr: 'ADR-12', title: 'A hand-off readiness criterion that does not hold' },
    'AIA-E015': { severity: 'error', deferrable: false, adr: 'ADR-23', title: 'aia.json is missing or malformed' },
    'AIA-E017': { severity: 'error', deferrable: false, adr: 'ADR-106', title: 'An instance laid out before ADR-106, under docs/' },
    'AIA-E018': { severity: 'error', deferrable: true, adr: 'ADR-161', title: 'A specification reference that is not a Contract Proposal under drafted/contracts/, or a realization that is not https' },
    'AIA-E016': { severity: 'error', deferrable: true, adr: 'ADR-9', title: 'A login in aia.json or a spec source that does not exist on GitHub' },
    'AIA-W001': { severity: 'warning', deferrable: true, adr: 'ADR-6', title: 'A flow requirement that no component requirement satisfies' },
    'AIA-W002': { severity: 'warning', deferrable: false, adr: 'ADR-7', title: 'A deferral whose finding no longer occurs' },
    'AIA-W003': { severity: 'warning', deferrable: false, adr: 'ADR-13', title: 'A view that selects nothing' },
    'AIA-W004': { severity: 'warning', deferrable: false, adr: 'ADR-13', title: 'A missing or empty narrative in a narrative-led Arc42 section (ADR-106)' },
    'AIA-W005': { severity: 'warning', deferrable: true, adr: 'ADR-9', title: 'An approval missing from the approvers of a decision (an error when approvals are enforced)' },
    'AIA-W006': { severity: 'warning', deferrable: false, adr: 'ADR-10', title: "A proposed label on a decision's issue that no element named in its ADR matches" },
    'AIA-W008': { severity: 'warning', deferrable: true, adr: 'ADR-72', title: 'A change of the lead architect without the approval of the outgoing or the incoming lead architect (both, and an error, when approvals are enforced)' },
    'AIA-W009': { severity: 'warning', deferrable: false, adr: 'ADR-76', title: 'An engineering spec issue edited by hand, with no open challenge, on a pull request that touches its element' },
    'AIA-W010': { severity: 'warning', deferrable: false, adr: 'ADR-98', title: 'A boundary relationship of a component, introduced or changed, without a protocol or a contract (a specification, or a realization at an external end)' },
    'AIA-W011': { severity: 'warning', deferrable: false, adr: 'ADR-120', title: "A hand-off, a deferral or a version bump without the lead architect's approval (an error when approvals are enforced)" },
    'AIA-W013': { severity: 'warning', deferrable: false, adr: 'ADR-161', title: 'A Contract Proposal that does not parse, whose top-level key does not match its file name, or an empty prose one' },
    'AIA-W012': { severity: 'warning', deferrable: false, adr: 'ADR-11', title: 'An ADR introduces an element that an earlier ADR already introduced (it changes it)' },
    'AIA-A001': { severity: 'advice', deferrable: false, adr: 'ADR-7', title: 'AI advice: ADR content, a narrative or a requirement that does not match the model or its ADR' },
    'AIA-A002': { severity: 'advice', deferrable: false, adr: 'ADR-68', title: 'AI advice: a finding of the narrative review, rated critical, warning or suggestion' },
    'AIA-W007': { severity: 'warning', deferrable: false, adr: 'ADR-10', title: 'A proposed label older than labels.proposed_stale_days' }
}

/** Make a finding. ids are the element ids or other identifiers the finding concerns; they form its fingerprint. */
export function finding(code, ids, message, file) {
    const c = CODES[code]
    if (!c) throw new Error(`unknown finding code ${code}`)
    const list = (Array.isArray(ids) ? ids : [ids]).filter((x) => x !== undefined && x !== null).map(String)
    return {
        code,
        severity: c.severity,
        deferrable: c.deferrable,
        ids: list,
        fingerprint: [code, ...list].join(' '),
        message,
        ...(file ? { file } : {})
    }
}
