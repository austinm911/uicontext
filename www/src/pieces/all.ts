import type { Piece } from "./Piece.ts"

// Every piece's record, found by file: `pieces/<slug>.ts` exports `piece`. Nothing lists them. The
// docs load this module with the section that shows them, not with the page.

const records = import.meta.glob<Piece>(["./*.ts", "!./all.ts", "!./Piece.ts", "!./keys.ts"], { import: "piece", eager: true })

/** A piece's record, or undefined when it has none. */
export const pieceOf = (slug: string): Piece | undefined => records[`./${slug}.ts`]

/** The slugs with a record. */
export const pieceSlugs: ReadonlyArray<string> = Object.keys(records).map((key) => key.slice(2, -3))
