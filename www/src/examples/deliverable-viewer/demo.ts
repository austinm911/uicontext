import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { DeliverableCard, DeliverableViewer } from "../../../../src/Deliverable.ts"
import { sx, liveRegion } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { deck } from "./files.ts"

export const example = {
	title: "A deck the agent updated",
	description: "Open the card and the deck opens on the slide the agent added, marked New in the thumbnails. Page with the arrows or the keys, zoom, or download; Close puts the card back.",
	order: 1,
	stage: "fill",
}

const Message = UiSchema.TaggedEnum({ ClickedOpen: {}, ClickedDownload: {}, RequestedClose: {}, RequestedExpand: { expanded: Schema.Boolean } })

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", gap: space.lg, width: "100%" },
	viewer: { height: 460, borderRadius: corner.card, overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	tall: { height: 620 },
	note: { margin: 0, color: color.muted },
})

export const UpdatedDeck = Html.component({
	name: "UpdatedDeckExample",
	model: Schema.Struct({ open: Schema.Boolean, expanded: Schema.Boolean, downloads: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ open: true, expanded: false, downloads: 0 }),
	update: {
		ClickedOpen: ($) => $.evolve({ open: true }),
		ClickedDownload: ($) => $.evolve({ downloads: (n) => n + 1 }),
		RequestedClose: ($) => $.evolve({ open: false, expanded: false }),
		RequestedExpand: ($, { expanded }) => $.evolve({ expanded }),
	},
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(
		DeliverableCard(h, { name: "Halden-Account-Plan.pptx", content: deck, open: model.open, onOpen: Message.ClickedOpen(), onDownload: Message.ClickedDownload() }),
		h.p.attrs({ role: "status", ...sx(liveRegion.quiet, styles.note) }).children(model.downloads > 0 ? `Downloaded ${model.downloads === 1 ? "once" : `${model.downloads} times`}.` : null),
		model.open && h.div.attrs(sx(styles.viewer, model.expanded && styles.tall)).children(DeliverableViewer(h, {
			props: { id: "deck", name: "Halden-Account-Plan.pptx", title: "Halden account plan", content: deck, initialPage: 3, changed: [3], expanded: model.expanded },
			onEmit: { RequestedClose: () => Message.RequestedClose(), RequestedDownload: () => Message.ClickedDownload(), RequestedExpand: ({ expanded }) => Message.RequestedExpand({ expanded }) },
		})),
	),
})
