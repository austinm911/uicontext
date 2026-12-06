import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { type StepPickerApp, StepPicker } from "../../../../src/StepPicker.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { catalog } from "../_shared/automation.ts"
import { germanLabel, longTitle } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "A long app name and category, an event name with nowhere to break, Japanese and Arabic apps, an app with 120 events, a one-letter app, unavailable ones, and 1,284 apps in all.",
	uses: "step-panel",
}

const hard: ReadonlyArray<StepPickerApp> = [
	{
		id: "long", name: "Northwind Industries Holdings customer escalations", category: "Customer support, success and escalation management",
		description: longTitle,
		events: [
			{ id: "reconcile", label: "reconcile_invoices_with_parenthetical_registration_numbers", kind: "action", description: longTitle },
			...Array.from({ length: 120 }, (_, i) => ({ id: `e${i}`, label: `Update field ${i + 1}`, kind: "action" as const })),
		],
	},
	{ id: "de", name: germanLabel, category: "Kommunikation", events: [{ id: "send", label: "Benachrichtigung senden", kind: "action", disabled: "Ihr Tarif enthält diese App nicht" }] },
	{ id: "ja", name: "カレンダー", category: "生産性", description: "予定を作成・更新します", events: [{ id: "create", label: "予定を作成", kind: "action" }] },
	{ id: "ar", name: "البريد", category: "التواصل", description: "إرسال الرسائل واستلامها", events: [{ id: "send", label: "إرسال رسالة", kind: "action" }] },
	{ id: "x", name: "X", category: "Other", events: [{ id: "x", label: "X", kind: "action" }] },
	{ id: "none", name: "App with no actions", category: "Other", events: [{ id: "only-trigger", label: "New record", kind: "trigger" }] },
]

const filler: ReadonlyArray<StepPickerApp> = Array.from({ length: 1_284 - catalog.length - hard.length }, (_, i) => ({
	id: `app-${i}`, name: `App ${i + 1}`, category: `Category ${(i % 30) + 1}`, events: [{ id: "send", label: "Send message", kind: "action" }],
}))

const apps = [...catalog, ...hard, ...filler]

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", gap: space.md, inlineSize: "min(100%, 26rem)", blockSize: 460 },
	picked: { margin: 0, fontSize: font.sm, color: color.muted, overflowWrap: "anywhere" },
})

const Message = UiSchema.TaggedEnum({ Picked: { app: Schema.String, event: Schema.String }, Closed: {} })

export const StepPickerWorstCase = Html.component({
	name: "StepPickerWorstCase",
	model: Schema.NullOr(Schema.String),
	message: Message,
}).make({
	init: () => null,
	update: {
		Picked: (_$, { app, event }) => {
			const a = apps.find((x) => x.id === app)
			return `${a?.name ?? app}: ${a?.events.find((e) => e.id === event)?.label ?? event}`
		},
		Closed: () => "Closed without choosing",
	},
	view: (h, picked) =>
		h.div.attrs(sx(styles.frame)).children(
			StepPicker(h, {
				props: { apps, for: "action", recent: ["long", "ar", "ja", "x", "de"], agentId: "step-picker-worst" },
				onEmit: { RequestedChange: ({ app, event }) => Message.Picked({ app, event }), RequestedClose: () => Message.Closed() },
			}),
			h.p.attrs({ role: "status", ...sx(styles.picked) }).children(picked === null ? "Search “reconcile”, or open an app." : `Picked ${picked}`),
		),
})
