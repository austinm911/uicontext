import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { ChecklistItem } from "../../../../src/AgentPlan.ts"
import { WorkRail, type WorkRailCard } from "../../../../src/WorkRail.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { cameraFile, germanLabel, longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "A plan of 40 steps with long and non-Latin ones, long and unbroken file names, a deep folder, many apps; then a task that hasn’t started, in a 280px column.",
}

const progress: ReadonlyArray<ChecklistItem> = [
	{ id: "1", label: longTitle, status: "done" },
	{ id: "2", label: longUrl, status: "done" },
	{ id: "3", label: "請求書テンプレートを更新する", status: "in-progress" },
	{ id: "4", label: "مراجعة الفواتير مع فريق المالية", status: "not-started" },
	{ id: "5", label: "✅", status: "not-started" },
	...Array.from({ length: 35 }, (_, i): ChecklistItem => ({ id: `s${i}`, label: `Check region ${i + 1}`, status: "not-started" })),
]

const Card = Schema.Literals(["progress", "outputs", "context"])
const Message = UiSchema.TaggedEnum({ ToggledCard: { card: Card, open: Schema.Boolean }, OpenedOutput: { id: Schema.String } })

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg, width: "min(100%, 280px)" },
	rail: { padding: space.lg, borderRadius: corner.card, backgroundColor: color.raised },
})

export const WorkRailWorstCase = Html.component({
	name: "WorkRailWorstCase",
	model: Schema.Struct({ open: Schema.Array(Card), current: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: ["progress", "outputs", "context"], current: "long" }),
	update: {
		ToggledCard: ($, { card, open }) => $.evolve({ open: (all) => (open ? [...all.filter((c) => c !== card), card] : all.filter((c) => c !== card)) }),
		OpenedOutput: ($, { id }) => $.evolve({ current: (now) => (now === id ? null : id) }),
	},
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(
		h.div.attrs(sx(styles.rail)).children(WorkRail(h, {
			progress,
			outputs: [
				{ id: "long", name: longFile, detail: "Document · 1,284 pages", current: model.current === "long", onOpen: Message.OpenedOutput({ id: "long" }) },
				{ id: "camera", name: cameraFile, detail: "Image · 48 MB", current: model.current === "camera", onOpen: Message.OpenedOutput({ id: "camera" }) },
				{ id: "ja", name: "第四四半期の請求書.xlsx", generating: true, onOpen: Message.OpenedOutput({ id: "ja" }) },
				{ id: "x", name: "x", onOpen: Message.OpenedOutput({ id: "x" }) },
			],
			context: {
				connectors: [
					{ id: "files", name: "Files", mark: { letter: "F", tone: "blue" }, access: "Allowed" },
					{ id: "long", name: "Northwind Industries Holdings customer escalations", mark: { letter: "N", tone: "orange" }, access: germanLabel },
					{ id: "ar", name: "البريد", mark: { letter: "ب", tone: "green" }, access: "Asks first" },
					...Array.from({ length: 12 }, (_, i) => ({ id: `app-${i}`, name: `App ${i + 1}`, mark: { letter: "A", tone: "gray" as const } })),
				],
				folder: "Acme / Finance / 2026 / Q4 / Invoices with parenthetical registration numbers / Restated after the audit",
				files: [{ id: "f1", name: longFile }, { id: "f2", name: longUrl }, { id: "f3", name: "王秀英.docx" }],
			},
			open: model.open,
			onToggle: (card: WorkRailCard, open) => Message.ToggledCard({ card, open }),
		})),
		h.div.attrs(sx(styles.rail)).children(WorkRail(h, {
			progress: [],
			outputs: [],
			context: { connectors: [] },
			open: ["progress", "outputs", "context"],
			onToggle: (card: WorkRailCard, open) => Message.ToggledCard({ card, open }),
		})),
	),
})
