import { HtmlCommand } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { describe, expect, it } from "vitest"
import { ChannelList, ChannelListEvents, ChannelListMessage } from "../../src/templates/team-chat/components/ChannelList.ts"
import { type ChannelListDoc, groupByStatus, isOverdue, type ListItem } from "../../src/templates/team-chat/domain/ChannelTools.ts"

// A channel's List: adding items (the row stays open, empty text adds nothing), editing a title
// inline, changing a status, and the board's columns.

const item = (id: string, title: string, status: ListItem["status"], due: string | null = null): ListItem =>
	({ id, title, status, priority: "p1", owner: null, due })

const list: ChannelListDoc = {
	conversation: "launch-q3",
	title: "Launch tracker",
	items: [item("i1", "Press kit", "doing", "2026-12-01"), item("i2", "Pricing page", "todo"), item("i3", "Hero art", "done", "2026-11-20")],
	updatedAt: "2026-12-03T10:00:00.000Z",
}
const people = [{ id: "maya", name: "Maya Chen" }]
const props = { list, people, now: "2026-12-03T12:00:00.000Z", view: "table" as const }

describe("team chat: channel list", () => {
	it("adds a trimmed item under the open row's status, keeps the row open, and ignores empty text", () => {
		const s = Story.start(ChannelList, props)
		s.send(ChannelListMessage.ClickedAddItem({ status: "blocked" })).resolve(HtmlCommand.Focus, { found: true })
		s.send(ChannelListMessage.SubmittedNewItem({ title: "   " }))
		expect(s.current.emitted).toEqual([])
		s.send(ChannelListMessage.SubmittedNewItem({ title: "  Legal  review " })).emitted(ChannelListEvents.RequestedAdd({ title: "Legal review", status: "blocked" }))
		expect(s.current.model.adding).toEqual({ status: "blocked", text: "" })
		s.send(ChannelListMessage.PressedNewItemEscape())
		expect(s.current.model.adding).toBeNull()
	})

	it("changes a status, and ignores a value it doesn't know", () => {
		const s = Story.start(ChannelList, props)
		s.send(ChannelListMessage.PickedStatus({ id: "i2", value: "done" })).emitted(ChannelListEvents.RequestedChange({ item: { ...list.items[1]!, status: "done" } }))
		s.send(ChannelListMessage.PickedStatus({ id: "i2", value: "later" }))
		expect(s.current.emitted).toEqual([])
	})

	it("saves a title on Enter with the field's text, and puts it back on Escape", () => {
		const s = Story.start(ChannelList, props)
		s.send(ChannelListMessage.ClickedTitle({ id: "i1" })).resolve(HtmlCommand.Focus, { found: true })
		expect(s.current.model.editing).toEqual({ id: "i1", text: "Press kit" })
		// the submit carries what the field held, even if its last keys hadn't reached the model
		s.send(ChannelListMessage.UpdatedTitle({ text: "Press ki" }))
		s.send(ChannelListMessage.SubmittedTitle({ title: "Press kit v2" })).emitted(ChannelListEvents.RequestedChange({ item: { ...list.items[0]!, title: "Press kit v2" } }))
		expect(s.current.model.editing).toBeNull()
		s.send(ChannelListMessage.ClickedTitle({ id: "i2" })).resolve(HtmlCommand.Focus, { found: true })
		s.send(ChannelListMessage.UpdatedTitle({ text: "Something else" }))
		s.send(ChannelListMessage.PressedTitleEscape())
		expect(s.current.emitted).toEqual([])
		expect(s.current.model.editing).toBeNull()
	})

	it("groups items by status in order, with every status present, and knows what's overdue", () => {
		expect(groupByStatus(list.items).map((g) => [g.status, g.items.map((i) => i.id)])).toEqual([
			["todo", ["i2"]], ["doing", ["i1"]], ["blocked", []], ["done", ["i3"]],
		])
		expect(isOverdue(list.items[0]!, props.now)).toBe(true)
		expect(isOverdue(list.items[2]!, props.now)).toBe(false)
	})
})
