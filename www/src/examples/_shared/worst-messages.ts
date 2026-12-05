import type { ConversationMessage } from "../../../../src/kit/Conversation.ts"
import { aleksandra, christopher, j, xiuying, bot, longEmail, longUrl, longFile, cameraFile } from "./worst-case.ts"

// A conversation with the worst realistic names, links and files.

export const worstMessages: ReadonlyArray<ConversationMessage> = [
	{ id: "w1", actor: christopher, at: "2026-12-01T09:41:00Z", body: `Can you check ${longUrl} before the call? Forward anything odd to ${longEmail}.` },
	{
		id: "w2",
		actor: bot,
		onBehalfOf: aleksandra,
		at: "2026-12-01T09:42:00Z",
		body: "Found 1,284 invoices with the name cut off. Here's the list.",
		attachments: [
			{ id: "a1", name: longFile, size: 48_213_504, type: "application/pdf" },
			{ id: "a2", name: cameraFile, size: 3_204_112, type: "image/heic" },
		],
	},
	{ id: "w3", actor: j, at: "2026-12-01T09:43:00Z", body: "ok" },
	{ id: "w4", actor: xiuying, at: "2026-12-01T09:44:00Z", body: "我来看看发票模板。" },
]
