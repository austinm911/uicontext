import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Conversation, type ConversationMessage } from "../src/kit/Conversation.ts"
import { ssr, textOf } from "./kit-harness.ts"

// A sent message keeps its line breaks and shows its files; files alone never leave an empty bubble.

const ada = { id: "ada", name: "Ada Lovelace", kind: "person" } as const

const messages: ReadonlyArray<ConversationMessage> = [
	{
		id: "m1",
		actor: ada,
		at: "2026-12-01T09:40:00Z",
		body: "Draft the release notes\nand attach the changelog",
		attachments: [{ id: "f1", name: "CHANGELOG.txt", size: 21, type: "text/plain" }],
	},
	{
		id: "m2",
		actor: ada,
		at: "2026-12-01T09:41:00Z",
		body: "",
		attachments: [{ id: "f2", name: "invoice-4471.pdf", size: 48_200, type: "application/pdf", href: "/files/f2" }],
	},
]

const Page = Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => h.div.children(Conversation(h, { messages, me: ada.id, timeZone: "UTC" })),
})

describe("Thread attachments", () => {
	it("keeps a person's line breaks and lists each file with its kind and size", async () => {
		const html = await ssr(Page, {})
		expect(html).toMatch(/Draft the release notes<br\s*\/?>\s*and attach the changelog/u)
		const text = textOf(html)
		expect(text).toContain("TXT CHANGELOG.txt 21 B")
		expect(text).toContain("PDF invoice-4471.pdf 47 KB")
		expect(html).toContain('href="/files/f2"')
		expect(html.match(/aria-label="Attachments"/gu)).toHaveLength(2)
	})
})
