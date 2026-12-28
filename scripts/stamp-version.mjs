// Usage: node scripts/stamp-version.mjs <version>
import { fileURLToPath } from 'node:url'
import { VERSIONED, TEXTS, write, writeText, writeShrinkwrap, checkVersionArg } from './versions.mjs'

const version = process.argv[2]?.replace(/^v/, '')
checkVersionArg(version)
for (const file of VERSIONED) {
    write(file, version)
    console.log(`${fileURLToPath(file)}: ${version}`)
}
for (const file of TEXTS) {
    writeText(file, version)
    console.log(`${fileURLToPath(file)}: ${version}`)
}
writeShrinkwrap(version)
