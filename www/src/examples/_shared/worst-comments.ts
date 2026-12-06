import type { CommentThread } from "../../../../src/Comments.ts"
import { christopher, jo, fox, longUrl, germanLabel } from "./worst-case.ts"

export const worstComments: ReadonlyArray<CommentThread> = [
	{
		id: "wt1",
		comments: [
			{ id: "wc1", actor: christopher, body: `Same as ${longUrl}`, at: "2026-12-01T09:12:00Z", reactions: [{ emoji: "👀", count: 1284, mine: false, names: ["Jo"] }] },
			{ id: "wc2", actor: jo, body: "+1", at: "2026-11-01T09:40:00Z", mine: true },
			{ id: "wc3", actor: fox, body: germanLabel, at: "2023-06-01T09:44:00Z", edited: true },
		],
	},
]
