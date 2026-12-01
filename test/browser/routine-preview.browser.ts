import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { RoutineCard, SchedulePreview } from "../../src/kit/Routine.ts"
import { sx } from "../../src/Sx.ts"
import { scheme } from "../../src/themes.stylex.ts"
import { find, mount, until } from "./harness.ts"

const Request = Schema.Struct({ text: Schema.String, request: Schema.String, timeZone: Schema.String })
const Message = UiSchema.TaggedEnum({
	Requested: { preview: Request },
	Replied: { index: Schema.Number, refused: Schema.Boolean },
	Saved: { timeZone: Schema.String },
})
const Host = Html.component({
	name: "RoutinePreviewHost",
	props: Schema.Struct({ appearance: Schema.Literals(["light", "dark"]) }),
	model: Schema.Struct({
		requests: Schema.Array(Request),
		preview: Schema.optional(SchedulePreview),
		saves: Schema.Array(Schema.String),
	}),
	message: Message,
}).make({
	init: () => ({ requests: [], saves: [] }),
	update: {
		Requested: ($, { preview }) => $.evolve({ requests: (all) => [...all, preview] }),
		Replied: ($, { index, refused }) => {
			const request = $.model.requests[index]
			return request === undefined
				? $.model
				: $.evolve({
						preview: {
							request: request.request,
							text: request.text,
							nextRuns: [],
							...(refused ? { error: "Earlier check refused" } : { parsed: `Valid in ${request.timeZone}` }),
						},
					})
		},
		Saved: ($, { timeZone }) => $.evolve({ saves: (all) => [...all, timeZone] }),
	},
	view: (h, model) =>
		h.div.attrs(sx(scheme[h.props.appearance])).children(
			h.button.attrs({ type: "button", id: "reply-first" })
				.on("click", Message.Replied({ index: 0, refused: true })).children("Reply to first request"),
			h.button.attrs({ type: "button", id: "reply-current" })
				.on("click", Message.Replied({ index: 1, refused: false })).children("Reply to current request"),
			h.output.attrs({ id: "saved-zones" }).children(JSON.stringify(model.saves)),
			RoutineCard(h, {
				props: {
					id: "routine",
					title: "Morning digest",
					state: "active",
					trigger: { kind: "schedule", text: "Every weekday at 9am" },
					timeZone: "America/New_York",
					timeZones: ["America/New_York", "Europe/London"],
					can: ["reschedule"],
					requirePreview: true,
					preview: model.preview,
				},
				onEmit: {
					RequestedPreview: ({ text, request, timeZone }) =>
						request === undefined ? undefined : Message.Requested({ preview: { text, request, timeZone } }),
					RequestedReschedule: ({ timeZone }) => Message.Saved({ timeZone }),
					RequestedPause: () => undefined,
					RequestedResume: () => undefined,
					RequestedTest: () => undefined,
					RequestedApprove: () => undefined,
					RequestedDecline: () => undefined,
					RequestedDelete: () => undefined,
				},
			}),
		),
})

it.each(["light", "dark"] as const)("keeps native Save tied to the latest preview in %s", async (appearance) => {
	const { root, dispose } = mount(Host, { appearance })
	try {
		const button = (name: string) => page.getByRole("button", { name, exact: true })
		await button("Edit schedule").click()
		const zone = page.getByRole("combobox", { name: "Time zone" })
		await userEvent.selectOptions(zone, "Europe/London")
		await expect.element(button("Save schedule")).toBeDisabled()
		await expect.element(page.getByText("Checking schedule…")).toBeVisible()

		await button("Reply to current request").click()
		await expect.element(page.getByText("Understood as Valid in Europe/London.")).toBeVisible()
		await button("Reply to first request").click()
		await expect.element(page.getByText("Understood as Valid in Europe/London.")).toBeVisible()
		await expect.element(page.getByText("Earlier check refused")).not.toBeInTheDocument()
		await expect.element(button("Save schedule")).toBeEnabled()

		const save = await find<HTMLButtonElement>(root, 'button[type="submit"]')
		save.focus()
		await userEvent.keyboard("{Enter}")
		const output = await find(root, "#saved-zones")
		await until(() => output.textContent === '["Europe/London"]', "one save for the previewed zone")
		expect(root.querySelector("form")).toBeNull()
	} finally {
		await dispose()
	}
})
