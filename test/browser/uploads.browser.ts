import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { CropArea } from "../../src/upload/crop.ts"
import { Dropzone } from "../../src/upload/Dropzone.ts"
import { FileField } from "../../src/upload/FileField.ts"
import { ImageCrop } from "../../src/upload/ImageCrop.ts"
import { UploadQueue } from "../../src/upload/UploadQueue.ts"
import { worstUploads } from "../../www/src/examples/_shared/upload-worst-case.ts"
import { landscape } from "../../www/src/examples/_shared/uploads.ts"
import { find, mount, until } from "./harness.ts"

// The upload controls by real input: files chosen in the picker, dropped on the zone and on the
// page, and pasted; the reasons for files turned away; the queue's buttons and a hundred rows at
// 320px; the cropper from the keyboard and the wheel.

const mounted: Array<{ dispose: () => Promise<void> }> = []
afterEach(async () => {
	for (const m of mounted.splice(0)) await m.dispose()
})

const Message = UiSchema.TaggedEnum({
	Picked: { names: Schema.Array(Schema.String) },
	Refused: { messages: Schema.Array(Schema.String) },
	Requested: { what: Schema.String },
	Cropped: { area: CropArea },
})

const Log = Schema.Struct({ log: Schema.Array(Schema.String), area: Schema.NullOr(CropArea) })

const DropHost = Html.component({ name: "DropHost", model: Log, message: Message }).make({
	init: () => ({ log: [], area: null }),
	update: {
		Picked: ($, { names }) => $.evolve({ log: (l) => [...l, `picked ${names.join(",")}`] }),
		Refused: ($, { messages }) => $.evolve({ log: (l) => [...l, `refused ${messages.join(" / ")}`] }),
		Requested: ($, { what }) => $.evolve({ log: (l) => [...l, what] }),
		Cropped: ($, { area }) => $.evolve({ area }),
	},
	view: (h, model) =>
		h.div.children(
			Dropzone(h, {
				props: {
					label: "Upload logo",
					page: true,
					accept: { types: ["image/png", "image/jpeg", "image/svg+xml"], typeLabel: "PNG, JPG or SVG", typeNoun: "an image we can show", maxSize: 1024 * 1024, maxFiles: 3 },
				},
				onEmit: {
					RequestedPick: ({ files }) => Message.Picked({ names: files.map((f) => f.name) }),
					Refused: ({ refused }) => Message.Refused({ messages: refused.map((r) => r.message) }),
				},
			}),
			h.output.attr("data-log", model.log.join("\n")),
		),
})

const logOf = (root: HTMLElement) => root.querySelector("output")?.dataset["log"] ?? ""
const files = (...list: Array<File>) => {
	const data = new DataTransfer()
	for (const f of list) data.items.add(f)
	return data
}

it("takes files from the picker, a drop on the zone, a drop on the page and a paste, and says why it turned some away", async () => {
	const m = mount(DropHost, {})
	mounted.push(m)
	const input = await find<HTMLInputElement>(m.root, 'input[type="file"]')
	input.files = files(new File(["<svg/>"], "mark.svg", { type: "image/svg+xml" }), new File(["x"], "Logo.tiff", { type: "image/tiff" }), new File([], "empty.png", { type: "image/png" })).files
	input.dispatchEvent(new Event("change", { bubbles: true }))
	await until(() => logOf(m.root).includes("picked mark.svg"), "the picked file arrives")
	expect(logOf(m.root)).toContain("refused Logo.tiff isn't an image we can show. Use PNG, JPG or SVG. / empty.png is empty.")
	expect(m.root.querySelector('[role="alert"]')?.textContent).toContain("Logo.tiff isn't an image we can show.")

	// a drag over the page covers it; over the zone, the zone answers; the drop lands
	const zone = input.parentElement!
	const dropped = files(new File(["a"], "photo.jpg", { type: "image/jpeg" }))
	document.body.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dropped, bubbles: true, cancelable: true }))
	await until(() => document.body.textContent?.includes("Drop to upload") === true, "the page cover shows")
	zone.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dropped, bubbles: true, cancelable: true }))
	await until(() => zone.dataset["over"] === "zone", "the zone answers")
	zone.dispatchEvent(new DragEvent("drop", { dataTransfer: dropped, bubbles: true, cancelable: true }))
	await until(() => logOf(m.root).includes("picked photo.jpg"), "the dropped file arrives")
	await until(() => zone.dataset["over"] === undefined, "the drag state clears")

	// a drop beside the zone, with `page`, counts too and doesn't open the file in the tab
	const beside = files(new File(["b"], "second.png", { type: "image/png" }))
	const drop = new DragEvent("drop", { dataTransfer: beside, bubbles: true, cancelable: true })
	document.body.dispatchEvent(drop)
	expect(drop.defaultPrevented).toBe(true)
	await until(() => logOf(m.root).includes("picked second.png"), "a drop on the page arrives")

	// an image pasted with nothing focused gets a name
	document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: files(new File(["c"], "image.png", { type: "image/png" })), bubbles: true, cancelable: true }))
	await until(() => logOf(m.root).includes("picked Pasted image.png"), "the pasted image arrives")

	// a drag of text changes nothing
	const text = new DataTransfer()
	text.setData("text/plain", "hello")
	zone.dispatchEvent(new DragEvent("dragenter", { dataTransfer: text, bubbles: true, cancelable: true }))
	// a paste after it lands once the drag would have, without a wall-clock wait
	document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: files(new File(["d"], "after.png", { type: "image/png" })), bubbles: true, cancelable: true }))
	await until(() => logOf(m.root).includes("picked after.png"), "the later paste arrives")
	expect(zone.dataset["over"]).toBeUndefined()
})

const QueueHost = Html.component({ name: "QueueHost", model: Log, message: Message }).make({
	init: () => ({ log: [], area: null }),
	update: { Picked: ($) => $.model, Refused: ($) => $.model, Cropped: ($) => $.model, Requested: ($, { what }) => $.evolve({ log: (l) => [...l, what] }) },
	view: (h, model) =>
		h.div.children(
			UploadQueue(h, {
				props: { label: "Photos", files: worstUploads, pausable: true, locale: "en-US" },
				onEmit: {
					RequestedPause: ({ id }) => Message.Requested({ what: `pause ${id}` }),
					RequestedResume: ({ id }) => Message.Requested({ what: `resume ${id}` }),
					RequestedCancel: ({ id }) => Message.Requested({ what: `cancel ${id}` }),
					RequestedRetry: ({ id }) => Message.Requested({ what: `retry ${id}` }),
					RequestedRemove: ({ id }) => Message.Requested({ what: `remove ${id}` }),
					RequestedClearDone: () => Message.Requested({ what: "clear" }),
				},
			}),
			h.output.attr("data-log", model.log.join("\n")),
		),
})

it("shows a hundred files, a 2 GB video and a 120-character name at 320px without spilling, and asks for each action", async () => {
	const m = mount(QueueHost, {}, { width: 320, height: 700 })
	mounted.push(m)
	const list = await find(m.root, 'ul[aria-label="Photos"]')
	expect(list.querySelectorAll("li")).toHaveLength(104)
	expect(m.root.textContent).toContain("41 of 104 uploaded")
	expect(m.root.textContent).toContain("Waiting · 2 GB")
	expect(m.root.textContent).toContain("0 bytes")
	expect(m.root.scrollWidth).toBeLessThanOrEqual(320)
	for (const row of list.querySelectorAll<HTMLElement>("li")) expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth + 1)
	await userEvent.click(m.root.querySelector<HTMLElement>('button[aria-label^="Pause Quarterly"]')!)
	await userEvent.click(m.root.querySelector<HTMLElement>('button[aria-label^="Retry Contrato"]')!)
	await userEvent.click(m.root.querySelector<HTMLElement>('button[aria-label="Remove notes.txt"]')!)
	await userEvent.click(m.root.querySelector<HTMLElement>('button[aria-label="Cancel drone-survey-north-field.mov"]')!)
	await until(() => logOf(m.root).split("\n").length === 4, "four requests")
	expect(logOf(m.root)).toBe("pause long\nretry failed\nremove empty\ncancel huge")
})

const CropHost = Html.component({ name: "CropHost", model: Log, message: Message }).make({
	init: () => ({ log: [], area: null }),
	update: { Picked: ($) => $.model, Refused: ($) => $.model, Requested: ($) => $.model, Cropped: ($, { area }) => $.evolve({ area }) },
	view: (h, model) =>
		h.div.children(
			ImageCrop(h, {
				props: { src: landscape, label: "Cover", value: model.area, aspect: 1 },
				onEmit: { RequestedCrop: ({ area }) => Message.Cropped({ area }) },
			}),
			h.output.attr("data-area", model.area === null ? "" : `${Math.round(model.area.x)},${Math.round(model.area.y)},${Math.round(model.area.width)}`),
		),
})

it("crops from the keyboard and the wheel, inside the picture", async () => {
	const m = mount(CropHost, {}, { width: 480, height: 600 })
	mounted.push(m)
	const area = () => m.root.querySelector("output")?.dataset["area"] ?? ""
	await until(() => area() === "350,0,900", "the first crop is the centered square")
	const stage = await find(m.root, '[aria-roledescription="image cropper"]')
	stage.focus()
	await userEvent.keyboard("+")
	await until(() => area() === "391,41,818", "+ zooms in around the center")
	await userEvent.keyboard("{ArrowRight}")
	await until(() => area() === "375,41,818", "the picture moves right")
	await userEvent.keyboard("0")
	await until(() => area() === "350,0,900", "0 starts over")
	stage.dispatchEvent(new WheelEvent("wheel", { deltaY: -2000, clientX: stage.getBoundingClientRect().left + 1, clientY: stage.getBoundingClientRect().top + 1, bubbles: true, cancelable: true }))
	await until(() => area().endsWith(",225"), "the wheel zooms to the limit")
	for (let i = 0; i < 30; i++) await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}")
	await until(() => area().startsWith("0,"), "the picture stops at its edge")
})

const FieldHost = Html.component({ name: "FieldHost", model: Log, message: Message }).make({
	init: () => ({ log: [], area: null }),
	update: {
		Picked: ($, { names }) => $.evolve({ log: (l) => [...l, `picked ${names.join(",")}`] }),
		Refused: ($, { messages }) => $.evolve({ log: (l) => [...l, `refused ${messages.join(" / ")}`] }),
		Requested: ($) => $.model,
		Cropped: ($) => $.model,
	},
	view: (h, model) =>
		h.div.children(
			FileField(h, {
				props: {
					label: "Contracts",
					multiple: true,
					value: [{ id: "c1", name: "MSA.pdf", size: 1000, type: "application/pdf", outcome: { _tag: "Accepted", request: "c1" } }],
					accept: { types: [".pdf"], typeLabel: "PDF", typeNoun: "a PDF", maxFiles: 2 },
				},
				onEmit: {
					RequestedPick: ({ files }) => Message.Picked({ names: files.map((f) => f.name) }),
					Refused: ({ refused }) => Message.Refused({ messages: refused.map((r) => r.message) }),
					RequestedRemove: () => undefined,
					RequestedRetry: () => undefined,
				},
			}),
			h.output.attr("data-log", model.log.join("\n")),
		),
})

it("keeps a form's file field to its rules and counts the files it already has", async () => {
	const m = mount(FieldHost, {}, { width: 360 })
	mounted.push(m)
	const control = (await find<HTMLInputElement>(m.root, 'input[type="file"]')).parentElement!
	control.dispatchEvent(new DragEvent("drop", { dataTransfer: files(new File(["a"], "SOW.pdf"), new File(["b"], "NDA.docx"), new File(["c"], "Order.pdf")), bubbles: true, cancelable: true }))
	await until(() => logOf(m.root).includes("picked SOW.pdf"), "the PDF that fits arrives")
	expect(logOf(m.root)).toContain("refused NDA.docx isn't a PDF. / Only 2 files fit. Order.pdf wasn't added.")
	expect(m.root.querySelector('input[type="file"]')?.getAttribute("aria-invalid")).toBe("true")
})
