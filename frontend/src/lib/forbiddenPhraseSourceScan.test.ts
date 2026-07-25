/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  FORBIDDEN_AUTHORITY_PHRASES,
  FORBIDDEN_CONFLICT_PHRASES,
  FORBIDDEN_LIVE_DATA_PHRASES,
  FORBIDDEN_ROUTING_PHRASES,
  FORBIDDEN_SCHEDULING_PHRASES,
} from './municipalTruthContracts'

/**
 * P1-RX Commit G — second blocking layer for municipalTruthContracts.test.ts
 * (Commit A). That file exercises containsAnyPhrase/FORBIDDEN_*_PHRASES
 * against synthetic strings only. This scans every real source file under
 * frontend/src for the forbidden phrases themselves, so a phrase that
 * regresses back into actual component or label copy fails CI directly —
 * not just the synthetic contract check.
 */

// vitest always runs with the frontend package directory as the process cwd.
const SRC_ROOT = resolve(process.cwd(), 'src')
const SOURCE_EXTENSIONS = ['.ts', '.tsx']
const EXCLUDED_DIRS = new Set(['node_modules', 'dist'])

// This module is the one legitimate place the forbidden phrases appear —
// as the literal string constants being defined for everyone else to check.
const EXEMPT_FILES = new Set([resolve(SRC_ROOT, 'lib', 'municipalTruthContracts.ts')])

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry)) collectSourceFiles(fullPath, out)
      continue
    }
    if (entry.endsWith('.test.ts') || entry.endsWith('.test.tsx')) continue
    if (SOURCE_EXTENSIONS.some((ext) => entry.endsWith(ext))) out.push(fullPath)
  }
  return out
}

const ALL_FORBIDDEN_PHRASES: readonly string[] = [
  ...FORBIDDEN_LIVE_DATA_PHRASES,
  ...FORBIDDEN_SCHEDULING_PHRASES,
  ...FORBIDDEN_ROUTING_PHRASES,
  ...FORBIDDEN_CONFLICT_PHRASES,
  ...FORBIDDEN_AUTHORITY_PHRASES,
]

describe('forbidden P1-RX phrases never leak into real source', () => {
  const files = collectSourceFiles(SRC_ROOT).filter((file) => !EXEMPT_FILES.has(file))

  it('scans a non-trivial number of source files', () => {
    expect(files.length).toBeGreaterThan(50)
  })

  it.each(ALL_FORBIDDEN_PHRASES)('never appears in real source: "%s"', (phrase) => {
    const offenders = files.filter((file) => readFileSync(file, 'utf-8').includes(phrase))
    expect(offenders).toEqual([])
  })
})
