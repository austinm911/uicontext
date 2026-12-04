import { describe, expect, it } from "vitest"
import type { Actor } from "../src/domain/Actor.ts"
import { insertMention, mentionMatches, mentionQuery, mentionSegments, mentionsIn, pathMatches, pathsIn } from "../src/kit/Mention.ts"

// Mentions: "@Name" in plain text, read against who can be mentioned.

const ada: Actor = { id: "ada", name: "Ada", kind: "person" }
const adaL: Actor = { id: "ada-l", name: "Ada Lovelace", kind: "person" }
const ben: Actor = { id: "ben", name: "Ben Okafor", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
const everyone = [ada, adaL, ben, scout]

describe("mentionSegments", () => {
	it("splits text into plain runs and mentions, with offsets", () => {
		expect(mentionSegments("@Scout ask @Ben Okafor, please", everyone)).toEqual([
			{ _tag: "Mention", text: "@Scout", actor: scout, start: 0, end: 6 },
			{ _tag: "Text", text: " ask " },
			{ _tag: "Mention", text: "@Ben Okafor", actor: ben, start: 11, end: 22 },
			{ _tag: "Text", text: ", please" },
		])
	})

	it("prefers the longest name and won't run into another word", () => {
		expect(mentionSegments("hi @Ada Lovelace", everyone).at(-1)).toMatchObject({ actor: adaL })
		expect(mentionSegments("hi @Ada.", everyone).at(1)).toMatchObject({ actor: ada, text: "@Ada" })
		expect(mentionSegments("@Adams is not Ada", everyone)).toEqual([{ _tag: "Text", text: "@Adams is not Ada" }])
	})

	it("ignores an @ inside a word, such as an email address", () => {
		expect(mentionSegments("mail scout@Scout.dev", everyone)).toEqual([{ _tag: "Text", text: "mail scout@Scout.dev" }])
		expect(mentionSegments("(@Scout)", everyone).map((s) => s._tag)).toEqual(["Text", "Mention", "Text"])
	})
})

describe("mentionsIn", () => {
	it("lists each mentioned actor once, in the order of the actors", () => {
		expect(mentionsIn("@Scout and @Ben Okafor, then @Scout again", everyone).map((a) => a.id)).toEqual(["ben", "scout"])
		expect(mentionsIn("no one", everyone)).toEqual([])
	})
})

describe("typing a mention", () => {
	it("reads the query at the caret and offers matches by any word of a name", () => {
		expect(mentionQuery("ask @Ok")).toBe("Ok")
		expect(mentionQuery("ask @Sc then", 7)).toBe("Sc")
		expect(mentionQuery("mail me@example")).toBeNull()
		expect(mentionMatches(everyone, "ok").map((a) => a.id)).toEqual(["ben"])
		expect(mentionMatches(everyone, "").length).toBe(4)
		expect(mentionMatches(everyone, "", 2).length).toBe(2)
	})

	it("puts the picked name in place of the query, with the caret after it", () => {
		expect(insertMention("ask @Sc", 7, scout)).toEqual({ text: "ask @Scout ", caret: 11 })
		expect(insertMention("ask @Sc now", 7, scout)).toEqual({ text: "ask @Scout now", caret: 11 })
	})
})

describe("file mentions", () => {
	const paths = ["README.md", "src/app/routes.tsx", "src/invoices/InvoicesTable.tsx", "src/invoices/InvoicesTable.test.tsx", "src/ui/Button.tsx"]

	it("reads a path being typed as one query, slashes and all", () => {
		expect(mentionQuery("look at @src/inv")).toBe("src/inv")
		expect(insertMention("look at @src/inv", null, { id: "p", name: "src/invoices/InvoicesTable.tsx", kind: "system" }).text).toBe("look at @src/invoices/InvoicesTable.tsx ")
	})

	it("offers a file whose name starts with the query first, then a folder or word that does, then any path holding it", () => {
		expect(pathMatches(paths, "Invoices")).toEqual(["src/invoices/InvoicesTable.tsx", "src/invoices/InvoicesTable.test.tsx"])
		expect(pathMatches(paths, "src/ui")).toEqual(["src/ui/Button.tsx"])
		expect(pathMatches(paths, "test")[0]).toBe("src/invoices/InvoicesTable.test.tsx")
		expect(pathMatches(paths, "outes")).toEqual(["src/app/routes.tsx"])
		expect(pathMatches(paths, "", 2)).toEqual(["README.md", "src/app/routes.tsx"])
		expect(pathMatches(paths, "zzz")).toEqual([])
	})

	it("reads back the paths a text names, not a path that is only the start of another", () => {
		expect(pathsIn("Fix @src/invoices/InvoicesTable.tsx and check @README.md.", paths)).toEqual(["README.md", "src/invoices/InvoicesTable.tsx"])
		expect(pathsIn("see @src/invoices/InvoicesTable.test.tsx", ["src/invoices/InvoicesTable", ...paths])).toEqual(["src/invoices/InvoicesTable.test.tsx"])
		expect(pathsIn("mail me@src/ui/Button.tsx", paths)).toEqual([])
	})
})
