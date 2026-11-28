// SPDX-License-Identifier: GPL-3.0-only
// The reference version of MuseScore (src/framework/global/appversion.ts) is the submodule's and the only MuseScore
// version mentioned in code, comments and docs (npm run update-musescore-version sets it everywhere).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MUSE_APP_REVISION, MUSE_APP_VERSION } from '../src/framework/global/appversion'
import { Constants } from '../src/engraving/types/constants'
import { ROOT, staleMentions, submoduleVersion } from '../tools/musescoreversion'
import { hasSubmodule } from './helpers'

describe('MuseScore reference version', () => {
    it.skipIf(!hasSubmodule)('is the version of the MuseScore submodule', () => {
        expect({ version: MUSE_APP_VERSION, revision: MUSE_APP_REVISION }).toEqual(submoduleVersion())
    })

    it.skipIf(!hasSubmodule)('writes the file format of the submodule (Constants::MSC_VERSION)', () => {
        const h = readFileSync(`${ROOT}/MuseScore/src/engraving/types/constants.h`, 'utf8')
        expect(String(Constants.MSC_VERSION)).toBe(/MSC_VERSION = (\d+);/.exec(h)![1])
        expect(Constants.MSC_VERSION_STR).toBe(/MSC_VERSION_STR = "([^"]+)";/.exec(h)![1])
    })

    it('is the only MuseScore version mentioned (npm run update-musescore-version)', () => {
        expect(staleMentions(MUSE_APP_VERSION).map(s => `${s.file}:${s.line}: ${s.text}`)).toEqual([])
    })
})
