/*
 * SPDX-License-Identifier: GPL-3.0-only
 * MuseEncore — port of MuseScore Studio (https://github.com/musescore/MuseScore)
 *
 * The reference version of MuseScore (src/framework/global/appversion.ts) and its mentions in the repository: used
 * by tools/update-musescore-version.ts (sets the version from the submodule everywhere) and test/appversion.test.ts
 * (checks that the version is the submodule's and that no other MuseScore version is mentioned).
 */

import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(fileURLToPath(import.meta.url), '../..')
export const APP_VERSION_FILE = 'src/framework/global/appversion.ts'

export interface MuseScoreVersion {
    version: string
    revision: string
}

/** files that keep the versions they mention: the history, MuseScore's own files, scores and other data files */
const EXCLUDED = [
    /^claude_history\.md$/,
    /^MuseScore(\/|$)/,
    /(^|\/)package-lock\.json$/,
    /\.(mscx|mscz|mss|mpal|csv|ttf|otf|woff2?|png|jpg|svg|sf3|wasm|bin|zip|mxl|gz)$/i,
    /^fonts\/.*\.(json|txt)$/i, // font metadata and font logs (OFL.txt of the MuseScore fonts is checked: see below)
    /^shared\/notedetection\/basicpitch\//,
]
const INCLUDED = [/^fonts\/mscore[^/]*\/OFL\.txt$/]

function git(cwd: string, ...args: string[]): string {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
}

/** the version in appversion.ts */
export function currentVersion(): MuseScoreVersion {
    const src = readFileSync(join(ROOT, APP_VERSION_FILE), 'utf8')
    return {
        version: /MUSE_APP_VERSION = '([^']+)'/.exec(src)![1],
        revision: /MUSE_APP_REVISION = '([^']+)'/.exec(src)![1],
    }
}

/** the version of the MuseScore submodule (version.cmake and the commit), null without the submodule */
export function submoduleVersion(): MuseScoreVersion | null {
    const cmake = join(ROOT, 'MuseScore/version.cmake')
    if (!existsSync(cmake)) {
        return null
    }
    const src = readFileSync(cmake, 'utf8')
    const part = (name: string): string => new RegExp(`set\\(MUSE_APP_VERSION_${name} "(\\d+)"\\)`).exec(src)![1]
    return {
        version: `${part('MAJOR')}.${part('MINOR')}.${part('PATCH')}`,
        revision: git(join(ROOT, 'MuseScore'), 'rev-parse', '--short=7', 'HEAD'),
    }
}

/** the tag of the submodule's commit (v4.7.7), null if the commit has no tag */
export function submoduleTag(): string | null {
    try {
        return git(join(ROOT, 'MuseScore'), 'describe', '--tags', '--exact-match')
    } catch {
        return null
    }
}

/** the text files of the repository (tracked and new ones) that may mention the reference version */
export function versionedFiles(): string[] {
    return git(ROOT, 'ls-files', '--cached', '--others', '--exclude-standard')
        .split('\n')
        .filter(f => f && existsSync(join(ROOT, f)) && lstatSync(join(ROOT, f)).isFile()) // no submodules or links
        .filter(f => INCLUDED.some(r => r.test(f)) || !EXCLUDED.some(r => r.test(f)))
}

/** a version as a whole token (not part of a longer number like 4.7.70 or 14.7.7) */
export function versionToken(version: string): RegExp {
    return new RegExp(`(?<![\\d.])${version.replace(/\./g, '\\.')}(?!\\.?\\d)`, 'g')
}

export function revisionToken(revision: string): RegExp {
    return new RegExp(`\\b${revision}\\b`, 'g')
}

/**
 * Mentions of MuseScore versions (MuseScore x.y.z, MuseScore Studio vx.y.z, tag vx.y.z, /vx.y.z/, (vx.y.z),
 * <programVersion>) other than the reference version. Mentions of older versions that something is compatible with
 * ("4.4.0" without MuseScore or v before it) are not found.
 */
export function staleMentions(current: string): { file: string; line: number; text: string }[] {
    const major = Number(current.split('.')[0])
    const MENTION = /(?:(?:MuseScore(?: Studio)?|mscore|reference(?: version)?:?|programVersion>)\s?v?|\bv)(\d+)\.(\d+)\.(\d+)(?![\d.]\d)/g
    const found: { file: string; line: number; text: string }[] = []
    for (const file of versionedFiles()) {
        const text = readFileSync(join(ROOT, file), 'utf8')
        if (text.includes('\0')) {
            continue // binary
        }
        text.split('\n').forEach((line, i) => {
            for (const m of line.matchAll(MENTION)) {
                const version = `${m[1]}.${m[2]}.${m[3]}`
                if (Number(m[1]) >= major && version !== current) {
                    found.push({ file, line: i + 1, text: line.trim() })
                }
            }
        })
    }
    return found
}
