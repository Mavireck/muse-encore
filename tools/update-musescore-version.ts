/*
 * SPDX-License-Identifier: GPL-3.0-only
 * MuseEncore — port of MuseScore Studio (https://github.com/musescore/MuseScore)
 *
 * Sets the reference version of MuseScore everywhere after the submodule was moved to a new tag:
 *
 *   git -C MuseScore fetch --depth 1 origin tag <tag> && git -C MuseScore checkout <tag> && npm run update-musescore-version
 *
 * Reads the version (version.cmake) and the revision of the MuseScore submodule, writes them to
 * src/framework/global/appversion.ts (the only place of the version in the code) and replaces the previous version
 * and revision in all comments, docs and tests (not in claude_history.md, scores and data files: see
 * tools/musescoreversion.ts). Then lists the remaining mentions of other versions, which test/appversion.test.ts
 * rejects. Nothing is committed.
 */

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
    APP_VERSION_FILE, ROOT, currentVersion, revisionToken, staleMentions, submoduleTag, submoduleVersion,
    versionToken, versionedFiles,
} from './musescoreversion'

const MSCORE = '/Applications/MuseScore 4.app/Contents/MacOS/mscore'

const next = submoduleVersion()
if (!next) {
    console.error('The MuseScore submodule is missing (git submodule update --init).')
    process.exit(1)
}
const tag = submoduleTag()
if (tag !== `v${next.version}`) {
    console.warn(`warning: the submodule's commit ${next.revision} is ${tag ? `tagged ${tag}` : 'not tagged'}, not v${next.version}`)
}
const prev = currentVersion()
console.log(`MuseScore ${prev.version} (${prev.revision}) -> ${next.version} (${next.revision})`)

const changed: string[] = []
for (const file of versionedFiles()) {
    const path = join(ROOT, file)
    const text = readFileSync(path, 'utf8')
    if (text.includes('\0')) {
        continue
    }
    let updated = text
    if (prev.version !== next.version) {
        updated = updated.replace(versionToken(prev.version), next.version)
    }
    if (prev.revision !== next.revision) {
        updated = updated.replace(revisionToken(prev.revision), next.revision)
    }
    if (updated !== text) {
        writeFileSync(path, updated)
        changed.push(file)
    }
}
if (!changed.includes(APP_VERSION_FILE) && (prev.version !== next.version || prev.revision !== next.revision)) {
    console.error(`${APP_VERSION_FILE} was not updated`)
    process.exit(1)
}
console.log(changed.length ? `updated:\n  ${changed.join('\n  ')}` : 'nothing to update')

// the file format version (Constants::MSC_VERSION) changes with the format, not with every release
const constantsH = readFileSync(join(ROOT, 'MuseScore/src/engraving/types/constants.h'), 'utf8')
const constantsTs = readFileSync(join(ROOT, 'src/engraving/types/constants.ts'), 'utf8')
const mscVersion = /MSC_VERSION = (\d+);/.exec(constantsH)![1]
if (!constantsTs.includes(`MSC_VERSION: ${mscVersion},`)) {
    console.warn(`warning: MuseScore writes the file format ${mscVersion} now (Constants::MSC_VERSION): port the format change`
        + ' and update src/engraving/types/constants.ts')
}

const stale = staleMentions(next.version)
if (stale.length) {
    console.warn('\nother MuseScore versions are still mentioned (test/appversion.test.ts fails):')
    for (const s of stale) {
        console.warn(`  ${s.file}:${s.line}: ${s.text}`)
    }
}

if (existsSync(MSCORE)) {
    const installed = /Version ([\d.]+)/.exec(execFileSync(MSCORE, ['--long-version'], { encoding: 'utf8' }))?.[1]
    if (installed !== next.version) {
        console.warn(`\nwarning: the installed MuseScore is ${installed}: install ${next.version} for the comparisons with mscore`)
    }
}
