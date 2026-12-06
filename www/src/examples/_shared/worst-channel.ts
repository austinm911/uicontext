import type { ChannelMessage } from "../../../../src/Channel.ts"
import { aleksandra, christopher, jo, fox, bot, longEmail, germanLabel } from "./worst-data.ts"

export const worstChannel: ReadonlyArray<ChannelMessage> = [
	{
		id: "wch1",
		actor: christopher,
		at: "2026-11-30T17:52:00Z",
		body: `Heads up: forward escalations to ${longEmail}`,
		replies: { count: 1, participants: [jo], lastAt: "2026-11-30T18:00:00Z" },
		reactions: [{ emoji: "👀", count: 1284, mine: false, names: [aleksandra.name] }],
	},
	{ id: "wch2", actor: bot, onBehalfOf: aleksandra, at: "2026-12-01T09:43:00Z", body: "Found 1,284 invoices with the name cut off." },
	{ id: "wch3", actor: fox, at: "2026-12-01T09:46:00Z", body: germanLabel },
]
