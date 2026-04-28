/** Placed-object root groups carry this key (string id). */
export const BESS_SELECTABLE_ID = 'bessSelectableId' as const

/** Site / helper geometry roles for AI matte passes (not counted as user assets). */
export const BESS_AI_GEOMETRY_ROLE = 'bessAiGeometryRole' as const
export type BessAiGeometryRole = 'ground' | 'grid' | 'interaction'

/** Hide subtree from AI geometry passes (drafts, UI-only). */
export const BESS_AI_PASS_EXCLUDE = 'bessAiPassExclude' as const
