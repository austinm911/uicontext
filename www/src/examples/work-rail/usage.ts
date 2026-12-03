import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { WorkRail, type WorkRailCard } from "../../../../src/kit/WorkRail.ts"

const Message = UiSchema.TaggedEnum({
	ToggledCard: { card: Schema.Literals(["progress", "outputs", "context"]), open: Schema.Boolean },
	OpenedFile: { id: Schema.String },
})

// which cards are open is yours; an output's press asks the app to open it in its viewer
export const Rail = (h: Html.H<typeof Message.Type>, open: ReadonlyArray<WorkRailCard>) =>
	WorkRail(h, {
		progress: [{ id: "1", label: "Match invoices to payments", status: "done" }, { id: "2", label: "Write up the mismatches", status: "in-progress" }],
		outputs: [{ id: "recon", name: "November-Reconciliation.xlsx", detail: "Spreadsheet · 3 sheets", onOpen: Message.OpenedFile({ id: "recon" }) }],
		context: { connectors: [{ id: "books", name: "Accounting", mark: { letter: "A", tone: "orange" } }], folder: "Finance / November close" },
		open,
		onToggle: (card, isOpen) => Message.ToggledCard({ card, open: isOpen }),
	})
