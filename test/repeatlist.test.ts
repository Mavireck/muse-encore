// SPDX-License-Identifier: GPL-3.0-only
// RepeatList::unwind: the measure sequences of MuseScore's repeat tests (src/engraving/tests/repeat_tests.cpp,
// scores in repeat_data/), read from the submodule.
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ROOT, initFonts } from './helpers'
import { loadScore, layoutScore } from '../src/index'
import { Fraction } from '../src/engraving/types/fraction'

const TESTS = `${ROOT}MuseScore/src/engraving/tests/repeat_tests.cpp`
const DATA = `${ROOT}MuseScore/src/engraving/tests/repeat_data`

/** [file, expected sequence] of every repeat("file", u"...") call (string literals may be split over lines) */
function repeatCases(): [string, string][] {
    const src = readFileSync(TESTS, 'utf8')
    const cases: [string, string][] = []
    for (const m of src.matchAll(/repeat\("([^"]+)",\s*((?:u"[^"]*"\s*)+)\)/g)) {
        const ref = [...m[2].matchAll(/u"([^"]*)"/g)].map(l => l[1]).join('')
        cases.push([m[1], ref.replace(/ /g, '')])
    }
    return cases
}

describe.skipIf(!existsSync(TESTS))('repeat list (MuseScore repeat_tests.cpp)', () => {
    const cases = existsSync(TESTS) ? repeatCases() : []

    it('finds the test cases', () => {
        expect(cases.length).toBeGreaterThanOrEqual(72)
    })

    it.each(cases)('%s', async (file, ref) => {
        await initFonts()
        const score = loadScore(readFileSync(`${DATA}/${file}`))
        layoutScore(score)
        score.setExpandRepeats(true)

        const sl: string[] = []
        for (const rs of score.repeatList()) {
            const startTick = rs.tick
            const endTick = rs.endTick()
            for (let m = score.tick2measure(Fraction.fromTicks(startTick)); m; m = m.nextMeasure()) {
                sl.push(String(m.no() + 1))
                if (m.endTick().ticks() >= endTick) {
                    break
                }
            }
        }
        expect(sl.join(';')).toBe(ref)
    })
})
