import { HtmlCommand, HtmlServer } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { Effect } from "effect"
import { describe, expect, it } from "vitest"
import {
	conversionNotes,
	draftOf,
	FieldEditor,
	FieldEditorEvents,
	FieldEditorMessage,
	type FieldEditorProps,
	fieldOf,
	fieldProblems,
	formatPreview,
	rollupResult,
	toneAfterKey,
} from "../src/kit/FieldEditor.ts"
import type { Property } from "../src/kit/Property.ts"

// The Field Editor: the draft, its checks, the field it asks to save, and the request and outcome.

const stage: Property = {
	key: "stage",
	label: "Stage",
	kind: "select",
	options: [
		{ value: "lead", label: "Lead", tone: "gray" },
		{ value: "won", label: "Won", tone: "green" },
	],
}

const fields: ReadonlyArray<Property> = [
	stage,
	{ key: "value", label: "Value", kind: "number", format: { style: "currency", currency: "USD" } },
	{ key: "company", label: "Company", kind: "relation", relation: { target: "companies" } },
]

const targets = [
	{
		value: "companies",
		label: "Companies",
		fields: [
			{ key: "employees", label: "Employees", kind: "number" as const },
			{ key: "founded", label: "Founded", kind: "date" as const },
		],
	},
]

const props = (extra: Partial<FieldEditorProps> = {}): FieldEditorProps => ({
	open: true,
	field: null,
	fields,
	targets,
	...extra,
})

describe("the draft", () => {
	it("starts from the field, and a new field from nothing", () => {
		expect(draftOf(stage).options.map((o) => o.label)).toEqual(["Lead", "Won"])
		expect(draftOf(null)).toMatchObject({ name: "", kind: "text", options: [] })
		expect(draftOf(null, targets).target).toBe("companies")
	})

	it("checks the name, the choices, the formula, the relation and the rollup", () => {
		const p = props()
		expect(fieldProblems(draftOf(null), p).name).toBe("Give the field a name.")
		expect(fieldProblems({ ...draftOf(null), name: " value " }, p).name).toBe("There's already a field named value.")
		// a field keeps its own name
		expect(fieldProblems(draftOf(stage), props({ field: stage }))).toEqual({})
		expect(fieldProblems({ ...draftOf(null), name: "Tier", kind: "select" }, p).choices).toBe("Add at least one choice.")
		expect(
			fieldProblems(
				{ ...draftOf(null), name: "Tier", kind: "select", options: [{ value: "", label: "Gold" }, { value: "", label: "gold" }] },
				p,
			).choices,
		).toBe("Two choices have the same name.")
		expect(fieldProblems({ ...draftOf(null), name: "Score", kind: "formula", formula: "  " }, p).formula).toBe(
			"Write the formula.",
		)
		expect(fieldProblems({ ...draftOf(null), name: "Size", kind: "rollup" }, p).rollup).toBeDefined()
		expect(fieldProblems({ ...draftOf(null), name: "Account", kind: "relation", target: "" }, p).target).toBe(
			"Pick what it links to.",
		)
	})

	it("builds the field: a new key from the name, only what its kind uses", () => {
		const p = props()
		const draft = { ...draftOf(null), name: "Next step", kind: "select" as const, options: [{ value: "", label: "Call back", tone: "blue" as const }] }
		expect(fieldOf(draft, p)).toEqual({
			key: "nextStep",
			label: "Next step",
			kind: "select",
			options: [{ value: "callBack", label: "Call back", tone: "blue" }],
		})
		// a taken key gets a number
		expect(fieldOf({ ...draftOf(null), name: "Value!", kind: "number" }, p).key).toBe("value2")
		// editing keeps the key and the choices' values; changing the kind drops the old kind's settings
		expect(fieldOf({ ...draftOf(stage), name: "Pipeline stage" }, props({ field: stage }))).toMatchObject({
			key: "stage",
			label: "Pipeline stage",
			options: stage.options,
		})
		expect(fieldOf({ ...draftOf(stage), kind: "text" }, props({ field: stage }))).toEqual({
			key: "stage",
			label: "Stage",
			kind: "text",
		})
		expect(
			fieldOf(
				{ ...draftOf(null), name: "Company size", kind: "rollup", rollupRelation: "company", rollupField: "employees", aggregate: "sum" },
				p,
			),
		).toMatchObject({ rollup: { relation: "company", field: "employees", aggregate: "sum" }, result: "number" })
		expect(fieldOf({ ...draftOf(null), name: "Fit", kind: "rating", max: 7 }, p)).toEqual({
			key: "fit",
			label: "Fit",
			kind: "rating",
			max: 7,
		})
		expect(fieldOf({ ...draftOf(null), name: "Weighted", kind: "formula", formula: 'prop("Value") * 2', result: "number" }, p)).toMatchObject({
			formula: 'prop("Value") * 2',
			result: "number",
		})
	})

	it("previews a number format, and knows what a rollup gives", () => {
		expect(formatPreview({ style: "currency", currency: "USD", decimals: 2 }, "en-US")).toBe("$1,234.50")
		expect(formatPreview({ style: "percent" }, "en-US")).toBe("12.5%")
		expect(formatPreview({ style: "integer" }, "en-US")).toBe("1,235")
		expect(rollupResult("latest", undefined)).toBe("date")
		expect(rollupResult("max", { key: "d", label: "D", kind: "date" })).toBe("date")
		expect(rollupResult("showAll", undefined)).toBe("text")
	})
})

describe("FieldEditor", () => {
	it("shows every problem only once a save is tried", () => {
		const s = Story.start(FieldEditor, props({ outcome: null }))
		s.send(FieldEditorMessage.SubmittedField())
		expect(s.current.emitted).toEqual([])
		expect(s.model.tried).toBe(true)
	})

	it("edits choices: add, rename, color, reorder and remove", () => {
		const s = Story.start(FieldEditor, props({ field: stage }))
		s.send(FieldEditorMessage.ClickedAddChoice())
		s.send(FieldEditorMessage.UpdatedChoiceLabel({ index: 2, label: "Lost" }))
		s.send(FieldEditorMessage.PickedChoiceTone({ index: 2, tone: "red" }))
		s.send(FieldEditorMessage.ClickedMoveChoiceUp({ index: 2 }))
		expect(s.model.draft.options.map((o) => `${o.label}:${o.tone}`)).toEqual(["Lead:gray", "Lost:red", "Won:green"])
		s.send(FieldEditorMessage.ClickedMoveChoiceDown({ index: 0 }))
		s.send(FieldEditorMessage.ClickedRemoveChoice({ index: 2 }))
		expect(s.model.draft.options.map((o) => o.label)).toEqual(["Lost", "Lead"])
	})

	it("types choices as a list: Enter adds the next, Backspace on an empty one removes it, Alt+arrows move", () => {
		const s = Story.start(FieldEditor, props({ field: stage }))
		s.send(FieldEditorMessage.PressedChoiceKey({ index: 0, key: "Enter", alt: false }))
		s.resolve(HtmlCommand.Focus, { found: true })
		expect(s.model.draft.options.map((o) => o.label)).toEqual(["Lead", "", "Won"])
		// Enter in a choice never submits the field
		expect(s.current.emitted).toEqual([])
		s.send(FieldEditorMessage.PressedChoiceKey({ index: 1, key: "Backspace", alt: false }))
		s.resolve(HtmlCommand.Focus, { found: true })
		expect(s.model.draft.options.map((o) => o.label)).toEqual(["Lead", "Won"])
		s.send(FieldEditorMessage.PressedChoiceKey({ index: 1, key: "ArrowUp", alt: true }))
		s.resolve(HtmlCommand.Focus, { found: true })
		expect(s.model.draft.options.map((o) => o.label)).toEqual(["Won", "Lead"])
		// Backspace in a named choice and an arrow without Alt are the input's own
		s.send(FieldEditorMessage.PressedChoiceKey({ index: 0, key: "Backspace", alt: false }))
		s.send(FieldEditorMessage.PressedChoiceKey({ index: 0, key: "ArrowDown", alt: false }))
		expect(s.model.draft.options.map((o) => o.label)).toEqual(["Won", "Lead"])
	})

	it("drops a dragged choice before or after another", () => {
		const three: Property = { ...stage, options: [...stage.options!, { value: "lost", label: "Lost", tone: "red" }] }
		const s = Story.start(FieldEditor, props({ field: three }))
		s.send(FieldEditorMessage.DroppedChoice({ from: 2, to: 0, after: false }))
		expect(s.model.draft.options.map((o) => o.label)).toEqual(["Lost", "Lead", "Won"])
		s.send(FieldEditorMessage.DroppedChoice({ from: 0, to: 2, after: true }))
		expect(s.model.draft.options.map((o) => o.label)).toEqual(["Lead", "Won", "Lost"])
		s.send(FieldEditorMessage.DroppedChoice({ from: 0, to: 1, after: true }))
		expect(s.model.draft.options.map((o) => o.label)).toEqual(["Won", "Lead", "Lost"])
	})

	it("warns what saving does to values people entered", () => {
		expect(conversionNotes(draftOf(stage), stage)).toEqual([])
		expect(conversionNotes(draftOf(stage), null)).toEqual([])
		expect(conversionNotes({ ...draftOf(stage), kind: "number" }, stage)).toEqual(["Values that aren't numbers are cleared."])
		expect(conversionNotes({ ...draftOf(stage), kind: "multiSelect" }, stage)).toEqual(["Each record keeps its choice."])
		expect(conversionNotes({ ...draftOf(stage), kind: "formula" }, stage)[0]).toContain("Values typed in by hand are lost")
		const lostWon = { ...draftOf(stage), options: stage.options!.slice(0, 1) }
		expect(conversionNotes(lostWon, stage)).toEqual(["Records set to Won will have that choice cleared."])
		const relation: Property = { key: "company", label: "Company", kind: "relation", relation: { target: "companies" } }
		expect(conversionNotes({ ...draftOf(relation), target: "people" }, relation)).toEqual([
			"Linking to another collection clears every existing link.",
		])
		expect(conversionNotes({ ...draftOf(relation), multiple: false }, relation)).toEqual([
			"Records linked to more than one record keep only the first link.",
		])
		const fit: Property = { key: "fit", label: "Fit", kind: "rating", max: 5 }
		expect(conversionNotes({ ...draftOf(fit), max: 3 }, fit)).toEqual(["Ratings above 3 become 3."])
	})

	it("moves a choice's color with the arrow keys, Home and End, keeping the swatches open", () => {
		expect(toneAfterKey("gray", "ArrowRight")).toBe("red")
		expect(toneAfterKey("red", "ArrowUp")).toBe("gray")
		expect(toneAfterKey("gray", "ArrowLeft")).toBe("purple")
		expect(toneAfterKey("purple", "ArrowDown")).toBe("gray")
		expect(toneAfterKey("blue", "Home")).toBe("gray")
		expect(toneAfterKey("blue", "End")).toBe("purple")
		expect(toneAfterKey("blue", "Tab")).toBeNull()
		const s = Story.start(FieldEditor, props({ field: stage }))
		s.send(FieldEditorMessage.ToggledTonePicker({ index: 1, open: true }))
		s.send(FieldEditorMessage.PressedSwatchKey({ index: 1, key: "ArrowRight" }))
		expect(s.model.draft.options.map((o) => o.tone)).toEqual(["gray", "blue"])
		expect(s.model.toneOpen).toBe(1)
		s.resolve(HtmlCommand.Focus, { found: true })
		s.send(FieldEditorMessage.PressedSwatchKey({ index: 1, key: "Home" }))
		s.resolve(HtmlCommand.Focus, { found: true })
		expect(s.model.draft.options[1]?.tone).toBe("gray")
	})

	it("makes the picked swatch the color group's one Tab stop", async () => {
		const { html } = await Effect.runPromise(HtmlServer.renderToHtml(FieldEditor as never, props({ field: stage }) as never))
		expect(html).toMatch(/role="radio"[^>]*aria-checked="true"[^>]*tabindex="0"/u)
		expect(html).toMatch(/role="radio"[^>]*aria-checked="false"[^>]*tabindex="-1"/u)
	})

	it("asks to save the field, is busy while pending, and closes once accepted", () => {
		const s = Story.start(FieldEditor, props({ outcome: null }))
		s.send(FieldEditorMessage.UpdatedName({ name: "Region" }))
		s.send(FieldEditorMessage.PickedKind({ kind: "select" }))
		s.send(FieldEditorMessage.UpdatedChoiceLabel({ index: 0, label: "EMEA" }))
		s.send(FieldEditorMessage.SubmittedField())
		const request = s.model.saving!
		s.emitted(
			FieldEditorEvents.RequestedSaveField({
				request,
				field: { key: "region", label: "Region", kind: "select", options: [{ value: "emea", label: "EMEA", tone: "gray" }] },
			}),
		)
		// busy: neither edits nor another save go through
		s.props(props({ outcome: { _tag: "Pending", request } }))
		s.send(FieldEditorMessage.UpdatedName({ name: "Other" }))
		s.send(FieldEditorMessage.SubmittedField())
		s.send(FieldEditorMessage.ClickedCancel())
		expect(s.model.draft.name).toBe("Region")
		expect(s.current.emitted).toEqual([])
		s.send(FieldEditorMessage.SettledRequest({ outcome: { _tag: "Accepted", request } }))
		s.emitted(FieldEditorEvents.RequestedClose())
		expect(s.model.saving).toBe(null)
	})

	it("shows a refusal and keeps the draft for another try", () => {
		const s = Story.start(FieldEditor, props({ outcome: null }))
		s.send(FieldEditorMessage.UpdatedName({ name: "Region" }))
		s.send(FieldEditorMessage.SubmittedField())
		const request = s.model.saving!
		s.emitted(FieldEditorEvents.RequestedSaveField({ request, field: { key: "region", label: "Region", kind: "text" } }))
		s.send(FieldEditorMessage.SettledRequest({ outcome: { _tag: "Refused", request, reason: "Someone just added Region." } }))
		expect(s.model.refused).toBe("Someone just added Region.")
		expect(s.model.saving).toBe(null)
		expect(s.model.draft.name).toBe("Region")
		// an answer to an older request changes nothing
		s.send(FieldEditorMessage.SettledRequest({ outcome: { _tag: "Accepted", request: "old.0" } }))
		expect(s.current.emitted).toEqual([])
		// editing clears the refusal; the retry carries a new request id
		s.send(FieldEditorMessage.UpdatedName({ name: "Sales region" }))
		expect(s.model.refused).toBe(null)
		s.send(FieldEditorMessage.SubmittedField())
		expect(s.model.saving).not.toBe(request)
		s.emitted(
			FieldEditorEvents.RequestedSaveField({ request: s.model.saving!, field: { key: "salesRegion", label: "Sales region", kind: "text" } }),
		)
	})

	it("saves and closes at once when the app gives no outcome", () => {
		const s = Story.start(FieldEditor, props())
		s.send(FieldEditorMessage.UpdatedName({ name: "Notes" }))
		s.send(FieldEditorMessage.SubmittedField())
		expect(s.current.emitted.map((e) => e._tag)).toEqual(["RequestedSaveField", "RequestedClose"])
	})

	it("deletes only with the delete permission, after a confirmation", () => {
		const s = Story.start(FieldEditor, props({ field: stage, outcome: null }))
		s.send(FieldEditorMessage.ClickedDeleteField())
		expect(s.model.confirmingDelete).toBe(false)
		const t = Story.start(FieldEditor, props({ field: stage, outcome: null, can: ["delete"] }))
		t.send(FieldEditorMessage.ClickedDeleteField())
		expect(t.model.confirmingDelete).toBe(true)
		t.send(FieldEditorMessage.ClickedConfirmDelete())
		t.emitted(FieldEditorEvents.RequestedDeleteField({ request: t.model.saving!, key: "stage" }))
	})

	it("takes a whole field from an agent", () => {
		const s = Story.start(FieldEditor, props())
		s.send(
			FieldEditorMessage.ProposedField({
				field: { label: "Renewal", kind: "date", description: "When the contract renews" },
			}),
		)
		expect(s.model.draft).toMatchObject({ name: "Renewal", kind: "date", description: "When the contract renews" })
	})

	it("renders a labelled dialog with the kind picker and the choices", async () => {
		const { html } = await Effect.runPromise(
			HtmlServer.renderToHtml(
				FieldEditor as never,
				props({ field: stage, can: ["delete"] }) as never,
			),
		)
		expect(html).toContain("Edit Stage")
		expect(html).toContain("◉   Select")
		expect(html).toContain('aria-label="Choice 1"')
		expect(html).toContain('aria-label="Color of Lead: Gray"')
		expect(html).toContain("Delete field")
		expect(html).toContain("Save field")
	})
})
