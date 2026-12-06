import { Story } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import { avatarLabel } from "../src/Avatar.ts"
import { initials } from "../src/domain/Format.ts"
import { pageForSize, pageItems } from "../src/Pagination.ts"
import { moveHandle, type ResizablePanel } from "../src/Resizable.ts"
import { stepStatus } from "../src/Stepper.ts"
import { splitTags, TagInput, TagInputEvents, TagInputMessage } from "../src/TagInput.ts"

describe("pagination", () => {
	it("keeps the first and last pages and the same number of slots as the page moves", () => {
		expect(pageItems(1, 3)).toEqual([1, 2, 3])
		expect(pageItems(1, 65)).toEqual([1, 2, 3, 4, 5, "gap", 65])
		expect(pageItems(30, 65)).toEqual([1, "gap", 29, 30, 31, "gap", 65])
		expect(pageItems(65, 65)).toEqual([1, "gap", 61, 62, 63, 64, 65])
		for (let page = 1; page <= 65; page++) expect(pageItems(page, 65)).toHaveLength(7)
	})

	it("keeps the first row in view when the page size changes", () => {
		// rows 1,281–1,284 at 5 a page are on page 257; at 20 a page they're on page 65
		expect(pageForSize(257, 5, 20)).toBe(65)
		expect(pageForSize(3, 20, 100)).toBe(1)
		expect(pageForSize(2, 100, 20)).toBe(6)
	})
})

describe("resizable", () => {
	const panels: ReadonlyArray<ResizablePanel> = [
		{ id: "folders", label: "Folders", defaultSize: 20, min: 14, max: 30, collapsible: true },
		{ id: "list", label: "Messages", defaultSize: 32, min: 22, max: 50 },
		{ id: "message", label: "Message", defaultSize: 48, min: 30 },
	]
	const sizes = [20, 32, 48]

	it("moves a handle within both neighbours' limits", () => {
		expect(moveHandle(panels, sizes, 1, 60)).toEqual([20, 40, 40])
		// the list can't pass 50%, nor the message drop under 30%
		expect(moveHandle(panels, sizes, 1, 95)).toEqual([20, 50, 30])
		expect(moveHandle(panels, sizes, 1, 0)).toEqual([20, 22, 58])
	})

	it("folds a collapsible panel dragged past half its minimum, but never from the keys", () => {
		expect(moveHandle(panels, sizes, 0, 5)).toEqual([0, 52, 48])
		expect(moveHandle(panels, sizes, 0, 5, false)).toEqual([14, 38, 48])
	})
})

describe("tags", () => {
	it("splits pasted lists on commas, semicolons and new lines", () => {
		expect(splitTags("design, docs;api\nmobile\r\n , ")).toEqual(["design", "docs", "api", "mobile"])
		expect(splitTags("one")).toEqual(["one"])
	})
})

describe("stepper", () => {
	const steps = [{ id: "upload", title: "Upload" }, { id: "map", title: "Map" }, { id: "review", title: "Review" }, { id: "invite", title: "Invite", optional: true }]
	it("marks steps before the current one complete, unless they have an error", () => {
		expect(stepStatus(steps, "review")).toEqual(["complete", "complete", "current", "upcoming"])
		expect(stepStatus(steps, "map", ["review"], ["upload", "map", "review"])).toEqual(["complete", "current", "error", "upcoming"])
		expect(stepStatus(steps, "upload", [], ["invite"])).toEqual(["current", "upcoming", "upcoming", "complete"])
	})
})

describe("avatar", () => {
	it("names the person and their presence, with grapheme-safe initials", () => {
		expect(avatarLabel({ name: "Ada Lovelace", presence: "dnd" })).toBe("Ada Lovelace, do not disturb")
		expect(avatarLabel({ name: "王秀英" })).toBe("王秀英")
		expect(initials("🦊 Fox")).toBe("F")
		expect(initials("Christopher Alexander Montgomery III")).toBe("CM")
	})
})

describe("tag input", () => {
	it("takes Enter on a row the list drew before the last keys as Enter on the text as it is", () => {
		// "BU" showed "Add “BU”"; "G" landed before the list was drawn again, so the list picked that row
		const s = Story.start(TagInput, { label: "Labels", tags: ["bug", "checkout"], suggestions: ["bug", "billing"] })
		s.send(TagInputMessage.RequestedText({ text: "BU" }))
		s.send(TagInputMessage.RequestedText({ text: "BUG" }))
		s.send(TagInputMessage.PickedTags({ tags: ["bug", "checkout", "\u0000create:BU"] }))
		expect(s.current.emitted).toEqual([])
		expect(s.current.model.error).toBe("“BUG” is already added.")
	})

	it("drops the tag just added from keys typed before the field was cleared on screen", () => {
		// "docs," added the tag; "BUG" landed while the field still showed "docs", so it read "docsB", "docsBU"…
		const props = { label: "Labels", tags: ["bug"], suggestions: [] }
		const s = Story.start(TagInput, props)
		s.send(TagInputMessage.RequestedText({ text: "docs" }))
		s.send(TagInputMessage.PressedComma()).emitted(TagInputEvents.RequestedChange({ tags: ["bug", "docs"] }))
		s.props({ ...props, tags: ["bug", "docs"] })
		s.send(TagInputMessage.RequestedText({ text: "docsB" }))
		s.send(TagInputMessage.RequestedText({ text: "docsBU" }))
		s.send(TagInputMessage.RequestedText({ text: "docsBUG" }))
		expect(s.current.model.text).toBe("BUG")
		s.send(TagInputMessage.PressedEnter())
		expect(s.current.model.error).toBe("“BUG” is already added.")
	})
})
