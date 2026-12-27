// Brands (ADR-13): the methodology's neutral default, overridden key by key by an instance's docs/brand/brand.json.
// File references (fonts, logo, icons) resolve against the brand file that names them; "dejavu:<file>" names a font
// shipped with the tooling.
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import opentype from 'opentype.js'

const require = createRequire(import.meta.url)
const DEFAULT_DIR = fileURLToPath(new URL('../../brand/', import.meta.url))
const DEJAVU = join(dirname(require.resolve('dejavu-fonts-ttf/package.json')), 'ttf')

function isObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** Merge b over a; file references in b are made absolute against dirB first. */
function merge(a, b) {
    if (!isObject(a) || !isObject(b)) return b
    const out = { ...a }
    for (const [k, v] of Object.entries(b)) out[k] = isObject(v) && isObject(a[k]) ? merge(a[k], v) : v
    return out
}

const FILE_KEYS = new Set(['regular', 'bold', 'icon', 'file'])

function absolutise(value, dir) {
    if (Array.isArray(value)) return value.map((v) => absolutise(v, dir))
    if (!isObject(value)) return value
    return Object.fromEntries(
        Object.entries(value).map(([k, v]) => {
            if (FILE_KEYS.has(k) && typeof v === 'string') {
                return [k, v.startsWith('dejavu:') ? join(DEJAVU, v.slice(7)) : resolve(dir, v)]
            }
            return [k, absolutise(v, dir)]
        })
    )
}

function readBrand(file) {
    return absolutise(JSON.parse(readFileSync(file, 'utf8')), dirname(file))
}

/** The brand for an instance: the default, merged with docs/brand/brand.json when it exists. */
export function loadBrand(root) {
    let brand = readBrand(join(DEFAULT_DIR, 'brand.json'))
    const own = root ? join(root, 'docs', 'brand', 'brand.json') : null
    if (own && existsSync(own)) brand = merge(brand, readBrand(own))
    const font = (file) => {
        const b = readFileSync(file)
        return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
    }
    return { ...brand, fonts: { regular: font(brand.font.regular), bold: font(brand.font.bold) } }
}
