// Usage: node scripts/check-versions.mjs <version>
// Fails unless every versioned file carries exactly <version> (a leading v, as in a tag, is ignored).
import { fileURLToPath } from 'node:url'
import { VERSIONED, TEXTS, read, readText, checkVersionArg } from './versions.mjs'

const version = process.argv[2]?.replace(/^v/, '')
checkVersionArg(version)
let ok = true
for (const file of VERSIONED) {
    const found = read(file)
    if (found !== version) {
        console.error(`${fileURLToPath(file)}: version ${found}, expected ${version}`)
        ok = false
    }
}
for (const file of TEXTS) {
    const found = readText(file)
    if (found !== version) {
        console.error(`${fileURLToPath(file)}: version ${found}, expected ${version}`)
        ok = false
    }
}
if (!ok) process.exit(1)
console.log(`all versions are ${version}`)
