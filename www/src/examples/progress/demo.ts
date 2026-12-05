import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { formatNumber } from "../../../../src/domain/Format.ts"
import { Progress } from "../../../../src/Progress.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	card: {
		display: "grid",
		gap: space.xl,
		inlineSize: "min(100%, 26rem)",
		padding: space.xl,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	note: { margin: 0, fontSize: font.sm, color: color.muted },
	actions: { display: "flex", gap: space.md },
})

const TOTAL = 1284
const BATCH = 97

const Phase = Schema.Literals(["idle", "reading", "importing", "done"])
const Message = UiSchema.TaggedEnum({ ClickedImport: {}, CompletedImportBatch: {}, ClickedCancel: {} })

// stands in for the server: each call imports one batch of contacts
const ImportBatch = Command.make("Example.ImportBatch", {}, () => Effect.sleep("180 millis").pipe(Effect.as(Message.CompletedImportBatch())))

export const ContactImport = Html.component({
	name: "ContactImport",
	// while the file is read the row count isn't known, so the bar has no value yet
	model: Schema.Struct({ phase: Phase, imported: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ phase: "idle", imported: 0 }),
	update: {
		ClickedImport: ($) => $.evolve({ phase: "reading", imported: 0 }).run(ImportBatch.make({})),
		CompletedImportBatch: ($) => {
			if ($.model.phase === "reading") return $.evolve({ phase: "importing" }).run(ImportBatch.make({}))
			if ($.model.phase !== "importing") return $.model
			const imported = Math.min(TOTAL, $.model.imported + BATCH)
			return imported === TOTAL ? $.evolve({ phase: "done", imported }) : $.evolve({ imported }).run(ImportBatch.make({}))
		},
		ClickedCancel: ($) => $.evolve({ phase: "idle", imported: 0 }),
	},
	view: (h, { phase, imported }) =>
		h.div.attrs(sx(styles.card)).children(
			Progress(h, {
				label: phase === "reading" ? "Reading contacts.csv…" : phase === "done" ? "Imported" : phase === "idle" ? "Ready to import" : "Importing contacts",
				value: phase === "reading" ? null : imported,
				max: TOTAL,
				valueText: `${formatNumber(imported)} of ${formatNumber(TOTAL)}`,
				tone: phase === "done" ? "success" : "accent",
			}),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(
				phase === "done" ? `${formatNumber(TOTAL)} contacts added to Customers.` : "Duplicates merge by email address.",
			),
			h.div.attrs(sx(styles.actions)).children(
				phase === "reading" || phase === "importing"
					? Button(h).on("click", Message.ClickedCancel()).children("Cancel")
					: Button(h, { tone: "primary" }).on("click", Message.ClickedImport()).children(phase === "done" ? "Import again" : "Import"),
			),
		),
})

export const example = { title: "Import", uses: "button-family domain" }
