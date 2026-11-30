import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Block, paragraph, plainText } from "../../src/kit/Blocks.ts"
import { Editor } from "../../src/kit/Editor.ts"
import { caretAtEnd, find, mount, until } from "./harness.ts"

// K-EDITOR in a real browser: pasted HTML comes in as blocks with nothing of its markup, and undo and
// redo walk back through what was typed.

const HostMessage = UiSchema.TaggedEnum({ Edited: { blocks: Schema.Array(Block) } })

const Host = Html.component({
	name: "Host",
	model: Schema.Struct({ blocks: Schema.Array(Block) }),
	message: HostMessage,
}).make({
	init: () => ({ blocks: [paragraph("b1", "Start")] }),
	update: { Edited: ($, { blocks }) => $.evolve({ blocks }) },
	view: (h, model) =>
		h.div.children(
			Editor(h, {
				key: "doc",
				props: { id: "doc", label: "Page", blocks: model.blocks },
				onEmit: {
					Changed: ({ blocks }) => HostMessage.Edited({ blocks }),
					ChoseCommand: () => undefined,
					QueriedMention: () => undefined,
					RequestedAction: () => undefined,
					OpenedLink: () => undefined,
					OpenedMention: () => undefined,
					Blurred: () => undefined,
				},
			}),
			// what the app holds: each block's type and text
			h.output.children(model.blocks.map((b) => `${b.type}:${plainText(b.content)}`).join(" | ")),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

const setup = async () => {
	const mounted = mount(Host, {})
	dispose = mounted.dispose
	const editor = await find(mounted.root, '[role="textbox"][contenteditable="true"]')
	const held = () => mounted.root.querySelector("output")!.textContent ?? ""
	return { root: mounted.root, editor, held }
}

/** Pastes as the clipboard would: the same ClipboardEvent the browser fires, with its DataTransfer. */
const paste = (target: HTMLElement, data: Readonly<Record<string, string>>) => {
	const transfer = new DataTransfer()
	for (const [type, value] of Object.entries(data)) transfer.setData(type, value)
	target.dispatchEvent(new ClipboardEvent("paste", { clipboardData: transfer, bubbles: true, cancelable: true }))
}

describe("K-EDITOR in the browser", () => {
	it("pastes HTML as blocks, keeping text, marks and safe links, and none of its markup", async () => {
		const { editor, held, root } = await setup()
		editor.focus()
		caretAtEnd(editor)
		paste(editor, {
			"text/plain": "ignored when there is HTML",
			"text/html": [
				"<style>p{color:red}</style>",
				"<p>Hello <b>bold</b> <a href='javascript:alert(1)'>bad link</a> <a href='https://example.com/'>good link</a></p>",
				"<script>window.__pasted = true</script>",
				"<img src=x onerror='window.__pasted = true'>",
				"<h2 onclick='window.__pasted = true'>A heading</h2>",
				"<iframe src='https://example.com/'></iframe>",
			].join(""),
		})
		await until(() => held().includes("A heading"), "the pasted heading reaches the app")
		expect(held()).toContain("Hello bold bad link good link")
		expect(held()).toContain("heading2:A heading")
		expect(held()).not.toContain("color:red")
		// nothing ran, and nothing of the markup is in the page
		expect((window as { __pasted?: boolean }).__pasted).toBeUndefined()
		for (const tag of ["script", "img", "iframe", "style"]) expect(editor.querySelector(tag)).toBeNull()
		expect(root.querySelector('[onclick], [onerror], a[href^="javascript:"]')).toBeNull()
		expect(editor.querySelector('a[href="https://example.com/"]')?.textContent).toBe("good link")
		expect(editor.querySelector("strong, b")?.textContent).toBe("bold")
	})

	it("pastes plain text as paragraphs, one per line", async () => {
		const { editor, held } = await setup()
		editor.focus()
		caretAtEnd(editor)
		paste(editor, { "text/plain": " one\ntwo\nthree" })
		await until(() => held().includes("three"), "the pasted lines reach the app")
		expect(held()).toBe("paragraph:Start one | paragraph:two | paragraph:three")
	})

	it("undoes and redoes what was typed, as the app sees it", async () => {
		const { editor, held } = await setup()
		editor.focus()
		caretAtEnd(editor)
		await userEvent.keyboard(" more")
		await until(() => held() === "paragraph:Start more", "the typing reaches the app")
		const mod = /Mac|iPhone|iPad/u.test(navigator.platform) ? "Meta" : "Control"
		await userEvent.keyboard(`{${mod}>}z{/${mod}}`)
		await until(() => held() === "paragraph:Start", "undo reaches the app")
		await until(() => editor.textContent === "Start", "the editor shows the undone text")
		await userEvent.keyboard(`{${mod}>}{Shift>}z{/Shift}{/${mod}}`)
		await until(() => held() === "paragraph:Start more", "redo reaches the app")
		await until(() => editor.textContent === "Start more", "the editor shows the redone text")
	})
})
