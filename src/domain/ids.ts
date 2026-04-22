import type { Id } from '@/types/domain'

export function createId(prefix: string): Id {
  // Good enough for local-first V1; replace with ULID/UUID v4 if needed later.
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
}

