import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { MemoryViewer } from "../../src/kit/Memory.ts"
import { sx } from "../../src/Sx.ts"
import { scheme } from "../../src/themes.stylex.ts"
import { find, mount, until } from "./harness.ts"

const Correction = Schema.Struct({
	entry: Schema.String,
	text: Schema.String,
	request: Schema.optional(Schema.String),
	baseRevision: Schema.optional(Schema.String),
})
const Outcome = Schema.Struct({ request: Schema.String, refused: Schema.NullOr(Schema.String) })
const Message = UiSchema.TaggedEnum({
	Correction: Correction.fields,
	CompetingEdit: {},
	StaleSuccess: {},
	Refused: {},
	Accepted: {},
	Reset: {},
})
const Host = Html.component({
	name: "MemoryOutcomeHost",
	props: Schema.Struct({ appearance: Schema.Literals(["light", "dark"]) }),
	model: Schema.Struct({
		entryText: Schema.String,
		revision: Schema.String,
		corrections: Schema.Array(Correction),
		outcome: Schema.NullOr(Outcome),
		resets: Schema.Number,
	}),
	message: Message,
}).make({
	init: () => ({ entryText: "Original note", revision: "revision-one", corrections: [], outcome: null, resets: 0 }),
	update: {
		Correction: ($, { entry, text, request, baseRevision }) =>
			$.evolve({ corrections: (all) => [...all, { entry, text, request, baseRevision }] }),
		CompetingEdit: ($) => $.evolve({ entryText: "Competing note", revision: "revision-two" }),
		StaleSuccess: ($) =>
			$.evolve({ outcome: { request: $.model.corrections.at(-2)?.request ?? "old-request", refused: null } }),
		Refused: ($) =>
			$.evolve({ outcome: { request: $.model.corrections.at(-1)?.request ?? "", refused: "This memory changed." } }),
		Accepted: ($) => {
			const correction = $.model.corrections.at(-1)
			return correction?.request === undefined
				? $.model
				: $.evolve({
						entryText: correction.text,
						revision: "revision-three",
						outcome: { request: correction.request, refused: null },
					})
		},
		Reset: ($) => $.evolve({ resets: (count) => count + 1 }),
	},
	view: (h, model) =>
		h.div.attrs(sx(scheme[h.props.appearance])).children(
			h.button.attrs({ id: "compete", type: "button" }).on("click", Message.CompetingEdit()).children("Compete"),
			h.button.attrs({ id: "stale-success", type: "button" }).on("click", Message.StaleSuccess()).children("Stale success"),
			h.button.attrs({ id: "refuse", type: "button" }).on("click", Message.Refused()).children("Refuse"),
			h.button.attrs({ id: "accept", type: "button" }).on("click", Message.Accepted()).children("Accept"),
			MemoryViewer(h, {
				props: {
					id: "account",
					label: "Saved memories",
					entries: [{ id: "note", text: model.entryText, state: "remembered", revision: model.revision }],
					can: ["correct", "reset"],
					timeZone: "UTC",
					correctionOutcome: model.outcome,
					resetScope: { count: 26 },
				},
				onEmit: {
					RequestedCorrect: ({ entry, text, request, baseRevision }) => Message.Correction({ entry, text, request, baseRevision }),
					RequestedForget: () => undefined,
					RequestedApprove: () => undefined,
					RequestedReject: () => undefined,
					RequestedMemory: () => undefined,
					RequestedReset: () => Message.Reset(),
				},
			}),
			h.output.attrs({ id: "corrections" }).children(JSON.stringify(model.corrections)),
			h.output.attrs({ id: "resets" }).children(String(model.resets)),
		),
})

const answer = async (root: HTMLElement, selector: string) => (await find<HTMLButtonElement>(root, selector)).click()

it.each(["light", "dark"] as const)("retains the same correction draft on a stale-base refusal in %s", async (appearance) => {
	const { root, dispose } = mount(Host, { appearance })
	try {
		const corrections = await find(root, "#corrections")
		const read = () => JSON.parse(corrections.textContent ?? "[]") as Array<typeof Correction.Type>
		await page.getByRole("button", { name: "Correct: Original note" }).click()
		const draft = await find<HTMLTextAreaElement>(root, "textarea")
		const save = await find<HTMLButtonElement>(root, 'button[type="submit"]')
		await userEvent.fill(draft, "  My unsaved draft  ")
		await answer(root, "#compete")
		await until(() => root.querySelector("textarea") === draft && !save.disabled, "the draft can save after the update")
		save.focus()
		await userEvent.keyboard("{Enter}")
		await until(() => read().length === 1, "the correction was submitted")
		expect(root.querySelector("textarea")).toBe(draft)
		expect(read()[0]).toMatchObject({ text: "My unsaved draft", baseRevision: "revision-one" })
		expect(read()[0]?.request).toBeTypeOf("string")
		expect(document.activeElement).toBe(save)
		await userEvent.keyboard("{Enter}")
		await answer(root, "#stale-success")
		await until(() => save.textContent === "Saving…", "an unrelated success keeps this attempt pending")
		expect(read()).toHaveLength(1)
		await answer(root, "#refuse")
		await expect.element(page.getByRole("alert")).toHaveTextContent("This memory changed.")
		expect(root.querySelector("textarea")).toBe(draft)
		expect(document.activeElement).toBe(save)
		expect(draft.value).toBe("  My unsaved draft  ")
		expect(draft.readOnly).toBe(false)

		await page.getByRole("button", { name: "Cancel" }).click()
		await expect.element(page.getByRole("button", { name: "Correct: Competing note" })).toBeVisible()
		expect(read()).toHaveLength(1)
		await page.getByRole("button", { name: "Correct: Competing note" }).click()
		const retryDraft = await find<HTMLTextAreaElement>(root, "textarea")
		await userEvent.fill(retryDraft, "Reviewed correction")
		await page.getByRole("button", { name: "Save", exact: true }).click()
		await until(() => read().length === 2, "the reviewed correction was submitted")
		expect(read()[1]).toMatchObject({ text: "Reviewed correction", baseRevision: "revision-two" })
		expect(read()[1]?.request).not.toBe(read()[0]?.request)
		await answer(root, "#stale-success")
		await expect.element(page.getByRole("button", { name: "Saving…" })).toBeVisible()
		expect(root.querySelector("textarea")).toBe(retryDraft)
		await answer(root, "#accept")
		await expect.element(page.getByRole("button", { name: "Correct: Reviewed correction" })).toBeVisible()
		expect(root.querySelector("textarea")).toBeNull()
	} finally {
		await dispose()
	}
})

it.each(["light", "dark"] as const)("confirms the full reset scope with native keyboard interaction in %s", async (appearance) => {
	const { root, dispose } = mount(Host, { appearance })
	try {
		const action = page.getByRole("button", { name: "Reset memory", exact: true })
		await expect.element(action).toBeVisible()
		const opener = [...root.querySelectorAll("button")].find((button) => button.textContent === "Reset memory")
		expect(opener).toBeDefined()
		await action.click()
		const questions = page.getByRole("dialog", { name: "Reset all memory?" })
		await questions.getByRole("button", { name: "Continue" }).click()
		const final = page.getByRole("dialog", { name: /Are you sure/u })
		await expect.element(final.getByText("All 26 remembered entries are removed for good.", { exact: true })).toBeVisible()
		await userEvent.keyboard("{Escape}")
		await expect.element(action).toHaveFocus()
		expect(document.activeElement).toBe(opener)
		expect(root.querySelector("#resets")?.textContent).toBe("0")
		await userEvent.keyboard("{Enter}")
		await questions.getByRole("button", { name: "Continue" }).click()
		const commit = final.getByRole("button", { name: "Reset memory" })
		await commit.click()
		await until(() => root.querySelector("#resets")?.textContent === "1", "only the final confirmation emits")
	} finally {
		await dispose()
	}
})
