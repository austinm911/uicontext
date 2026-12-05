import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { WorkRail, type WorkRailCard } from "../../../../src/kit/WorkRail.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Beside a running task",
	description: "Two steps done and struck through, one spinning, one to go; the file it's making; the apps, folder and files it reaches. Fold any card.",
	order: 1,
}

const Card = Schema.Literals(["progress", "outputs", "context"])
const Message = UiSchema.TaggedEnum({ ToggledCard: { card: Card, open: Schema.Boolean }, OpenedOutput: { id: Schema.String } })

const styles = stylex.create({ frame: { width: "min(100%, 19rem)", padding: space.lg, borderRadius: corner.card, backgroundColor: color.raised } })

export const RunningTask = Html.component({
	name: "WorkRailExample",
	model: Schema.Struct({ open: Schema.Array(Card), current: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ open: ["progress", "outputs", "context"], current: null }),
	update: {
		ToggledCard: ($, { card, open }) => $.evolve({ open: (all) => (open ? [...all.filter((c) => c !== card), card] : all.filter((c) => c !== card)) }),
		OpenedOutput: ($, { id }) => $.evolve({ current: (now) => (now === id ? null : id) }),
	},
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(WorkRail(h, {
		progress: [
			{ id: "1", label: "Read the data room", status: "done" },
			{ id: "2", label: "Check the latest feedback", status: "done" },
			{ id: "3", label: "Build the forecast", status: "in-progress" },
			{ id: "4", label: "Add the slide in the deck's style", status: "not-started" },
		],
		outputs: [
			{ id: "notes", name: "Forecast-notes.md", detail: "Document · 1 page", current: model.current === "notes", onOpen: Message.OpenedOutput({ id: "notes" }) },
			{ id: "deck", name: "Halden-Account-Plan.pptx", generating: true, onOpen: Message.OpenedOutput({ id: "deck" }) },
		],
		context: {
			connectors: [
				{ id: "files", name: "Files", mark: { letter: "F", tone: "blue" }, access: "Allowed" },
				{ id: "chat", name: "Team chat", mark: { letter: "T", tone: "purple" }, access: "Asks first" },
			],
			folder: "Halden / Data room",
			files: [{ id: "usage", name: "Halden-usage-Q4.xlsx" }, { id: "pilot", name: "Pilot-proposal-v3.docx" }],
		},
		open: model.open,
		onToggle: (card: WorkRailCard, open) => Message.ToggledCard({ card, open }),
	})),
})
