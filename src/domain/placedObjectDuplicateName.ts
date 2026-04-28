import type { Id, PlacedObject } from '@/types/domain'

/** Strip trailing " (n)" and legacy " Copy" suffixes so duplicates get a single numeric series. */
export function normalizeDuplicateBaseName(name: string): string {
  let s = name.trim()
  if (!s) return 'Object'
  s = s.replace(/\s+\(\d+\)\s*$/, '').trimEnd()
  s = s.replace(/(\s+Copy)+$/i, '').trimEnd()
  return s || 'Object'
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Next name like `Base (2)` after existing `Base`, `Base (2)`, … among `objects`. */
export function allocateDuplicateDisplayName(objects: Record<Id, PlacedObject>, sourceName: string): string {
  const base = normalizeDuplicateBaseName(sourceName)
  const suffixRe = new RegExp(`^${escapeRegExp(base)}\\s+\\((\\d+)\\)$`)
  let max = 0
  for (const o of Object.values(objects)) {
    const n = o.name.trim()
    if (n === base) max = Math.max(max, 1)
    const m = n.match(suffixRe)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `${base} (${max + 1})`
}
