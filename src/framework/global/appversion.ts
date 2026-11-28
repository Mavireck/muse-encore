/*
 * SPDX-License-Identifier: GPL-3.0-only
 * MuseEncore — port of MuseScore Studio (https://github.com/musescore/MuseScore)
 * Copyright (C) 2021-2026 MuseScore Limited and others
 *
 * The reference version of MuseScore Studio that this port follows (the tag of the MuseScore submodule): C++
 * IApplication::version() (MUSE_APP_VERSION of version.cmake) and IApplication::revision() (the build's git revision).
 * The only place of the version in the code; `npm run update-musescore-version` sets it (and every mention of it in
 * comments and docs) from the submodule, test/appversion.test.ts checks it.
 */

export const MUSE_APP_VERSION = '4.7.7'
export const MUSE_APP_REVISION = 'b750c43'
/** the git tag of the reference version in MuseScore's repository */
export const MUSE_APP_TAG = `v${MUSE_APP_VERSION}`
