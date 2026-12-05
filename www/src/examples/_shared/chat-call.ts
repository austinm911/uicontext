import type { CallParticipant } from "../../../../src/kit/Call.ts"

// Four people in a huddle: one speaking, one muted.

export const callers: ReadonlyArray<CallParticipant> = [
	{ id: "mira", name: "Mira Patel", speaking: true },
	{ id: "dana", name: "Dana Ruiz", muted: true },
	{ id: "ben", name: "Ben Okafor" },
	{ id: "maya", name: "Maya Chen" },
]
