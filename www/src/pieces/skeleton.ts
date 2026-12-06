import type { Piece } from "./Piece.ts"

export const piece: Piece = {
	keyboard: [],
	accessibility: [
		"The shapes are hidden from screen readers. Their SkeletonGroup is a busy `status` holding one hidden line, its `label` (“Loading issues”), so a screen reader hears what’s loading once rather than a pile of empty shapes.",
		"With reduced motion the sweep of light stops and the shapes breathe in place instead.",
	],
	worstCase: { none: "Grey shapes stand in for content that hasn’t arrived; there’s no app data in them to strain." },
}
