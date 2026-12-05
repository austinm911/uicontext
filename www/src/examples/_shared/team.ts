import type { Actor } from "../../../../src/domain/Actor.ts"

// The people in the examples: three teammates and their agent.

export const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
export const ben: Actor = { id: "ben", name: "Ben Okafor", kind: "person" }
export const mira: Actor = { id: "mira", name: "Mira Patel", kind: "person" }
export const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
export const members: ReadonlyArray<Actor> = [scout, ben, mira, ada]

/** "Today" in these examples, so the day separators read the same for every visitor. */
export const now = "2026-12-01T12:00:00Z"
