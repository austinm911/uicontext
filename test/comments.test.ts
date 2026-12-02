import { HtmlCommand, HtmlServer } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { Effect } from "effect"
import { describe, expect, it } from "vitest"
import type { Actor } from "../src/domain/Actor.ts"
import {
	Comments,
	CommentsEvents,
	CommentsMessage,
	type CommentsProps,
	mentionMatches,
	insertMention,
	mentionQuery,
	mentionsIn,
} from "../src/kit/Comments.ts"

// K-COMMENTS: mentions, posting as a request with a refusal that gives the draft back, own-comment
// edits and deletes, resolve, stop, and the server-rendered thread.

const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }
const alan: Actor = { id: "alan", name: "Alan Turing", kind: "person" }
const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }

const props = (extra: Partial<CommentsProps> = {}): CommentsProps => ({
	label: "Comments",
	me: ada,
	mentionables: [ada, alan, scout],
	threads: [
		{
			id: "t1",
			comments: [
				{ id: "c1", actor: alan, body: "Paging is off by one.", at: "2026-11-29T09:00:00Z" },
				{ id: "c2", actor: ada, body: "Agreed.", at: "2026-11-29T09:05:00Z", mine: true },
				{ id: "c3", actor: scout, body: "Looking…", at: "2026-11-29T09:06:00Z", streaming: true },
			],
		},
	],
	...extra,
})

describe("mentions", () => {
	it("finds the query being typed and the actors a body names", () => {
		expect(mentionQuery("ping @Sc")).toBe("Sc")
		expect(mentionQuery("mail me@example")).toBeNull()
		expect(mentionMatches([ada, alan, scout], "tu").map((a) => a.id)).toEqual(["alan"])
		expect(mentionsIn("@Scout and @Alan Turing, look", [ada, alan, scout]).map((a) => a.id)).toEqual(["alan", "scout"])
	})

	it("reads and fills the mention at the caret, not at the end", () => {
		const draft = "ask @Sc about the export"
		expect(mentionQuery(draft)).toBeNull()
		expect(mentionQuery(draft, 7)).toBe("Sc")
		expect(insertMention(draft, 7, scout)).toEqual({ text: "ask @Scout about the export", caret: 11 })
	})
})

describe("Comments logic", () => {
	it("picks a mention with the keyboard and posts with Mod+Enter, naming who was mentioned", () => {
		const s = Story.start(Comments, props())
		s.send(CommentsMessage.UpdatedDraft({ box: "t1", text: "On it, @sc" }))
		expect(s.model.mention).toEqual({ box: "t1", index: 0 })
		s.send(CommentsMessage.PressedBoxKey({ box: "t1", key: "Enter", mod: false }))
		expect(s.model.drafts.t1).toBe("On it, @Scout ")
		s.resolve(HtmlCommand.Select, { found: true })
		s.send(CommentsMessage.PressedBoxKey({ box: "t1", key: "Enter", mod: true }))
		const request = s.model.pending[0]!.request
		s.emitted(CommentsEvents.RequestedPost({ request, thread: "t1", body: "On it, @Scout", mentions: ["scout"] }))
		expect(s.model.drafts.t1).toBe("")
	})

	it("gives a refused comment back to its box", () => {
		const s = Story.start(Comments, props())
		s.send(CommentsMessage.UpdatedDraft({ box: ":new", text: "the secret is 42" }))
		s.send(CommentsMessage.PostedComment({ thread: null }))
		const request = s.model.pending[0]!.request
		s.emitted(CommentsEvents.RequestedPost({ request, thread: null, body: "the secret is 42", mentions: [] }))
		const refused = Story.start(Comments, props({ outcomes: [{ _tag: "Refused", request, reason: "No secrets in comments." }] }))
		expect(refused.model.pending).toEqual([])
		s.send(CommentsMessage.ClickedDismiss({ request }))
		expect(s.model.drafts[":new"]).toBe("the secret is 42")
	})

	it("edits and deletes only the reader's own comments", () => {
		const s = Story.start(Comments, props())
		s.send(CommentsMessage.ClickedEdit({ comment: "c1" }))
		expect(s.model.editing).toBeNull()
		s.send(CommentsMessage.ClickedEdit({ comment: "c2" }))
		s.send(CommentsMessage.UpdatedEditDraft({ text: "Agreed, and fixed." })).send(CommentsMessage.SavedEdit())
		s.emitted(CommentsEvents.RequestedEdit({ comment: "c2", body: "Agreed, and fixed." }))
		s.send(CommentsMessage.ClickedDelete({ comment: "c1" }))
		expect(s.current.emitted).toEqual([])
		s.send(CommentsMessage.ClickedDelete({ comment: "c2" }))
		s.emitted(CommentsEvents.RequestedDelete({ comment: "c2" }))
	})

	it("resolves a thread and stops a streaming reply", () => {
		const s = Story.start(Comments, props())
		s.send(CommentsMessage.ClickedResolve({ thread: "t1", resolved: true }))
		s.emitted(CommentsEvents.RequestedResolve({ thread: "t1", resolved: true }))
		s.send(CommentsMessage.ClickedStop({ comment: "c3" }))
		s.emitted(CommentsEvents.RequestedStop({ comment: "c3" }))
		s.send(CommentsMessage.ClickedStop({ comment: "c1" }))
		expect(s.current.emitted).toEqual([])
	})

	it("posts nothing for a reader who can't comment", () => {
		const s = Story.start(Comments, props({ cannotComment: "You can view this page." }))
		s.send(CommentsMessage.PostedComment({ thread: "t1", body: "hi" }))
		expect(s.current.emitted).toEqual([])
	})
})

describe("Comments on the server", () => {
	it("renders the thread, a mention chip, a Stop for a streaming reply, and the reply box", async () => {
		const withMention = props()
		const { html } = await Effect.runPromise(
			HtmlServer.renderToHtml(Comments, {
				...withMention,
				threads: [
					{
						...withMention.threads[0]!,
						comments: [
							...withMention.threads[0]!.comments,
							{ id: "c4", actor: alan, body: "Thanks @Ada Lovelace", at: "2026-11-29T09:07:00Z" },
						],
					},
				],
			}),
		)
		expect(html).toContain("Paging is off by one.")
		expect(html).toContain(">@Ada Lovelace<")
		expect(html).toContain(">Stop<")
		expect(html).toContain('placeholder="Reply…"')
		expect(html).toMatch(/aria-label="Alan Turing(&#39;|'|&#x27;)s comment"/u)
	})
})
