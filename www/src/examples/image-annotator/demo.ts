import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ImageAnnotator, ImageNote } from "../../../../src/ImageAnnotator.ts"
import { sx } from "../../../../src/Sx.ts"
import { checkoutScreen } from "../_shared/checkout-screen.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const start: ReadonlyArray<ImageNote> = [
	{ id: "n1", x: 0.33, y: 0.75, author: "Priya Raman", when: "2h ago", text: "The Pay button looks disabled while it isn't. Use the accent color." },
	{ id: "n2", x: 0.31, y: 0.44, author: "Wei Chen", when: "1h ago", text: "Card number needs the card brand's mark once it's typed." },
	{ id: "n3", x: 0.9, y: 0.6, author: "Ada Okafor", when: "Yesterday", text: "Show the tax line, even when it's zero.", resolved: true },
	{ id: "n4", x: 0.2, y: 0.93, author: "Tomás García", when: "20m ago", text: "This line fails contrast. Darken it, and link the terms." },
]

const Message = UiSchema.TaggedEnum({
	Added: { x: Schema.Number, y: Schema.Number, text: Schema.String },
	Resolved: { id: Schema.String, resolved: Schema.Boolean },
})

// a design review: the app keeps the notes and saves them; here they live in the page
export const DesignReview = Html.component({
	name: "DesignReview",
	model: Schema.Struct({ notes: Schema.Array(ImageNote), next: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ notes: start, next: 5 }),
	update: {
		Added: ($, { x, y, text }) => $.evolve({ notes: [...$.model.notes, { id: `n${$.model.next}`, x, y, text, author: "You", when: "Just now" }], next: $.model.next + 1 }),
		Resolved: ($, { id, resolved }) => $.evolve({ notes: $.model.notes.map((n) => (n.id === id ? { ...n, resolved } : n)) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			ImageAnnotator(h, {
				key: "review",
				props: { label: "Checkout screen, v3", src: checkoutScreen, alt: "A checkout page: a card form with a Pay button, and the order beside it", notes: model.notes },
				onEmit: {
					RequestedAdd: ({ x, y, text }) => Message.Added({ x, y, text }),
					RequestedResolve: ({ id, resolved }) => Message.Resolved({ id, resolved }),
				},
			}),
		),
})

export const example = { title: "Reviewing a design", description: "Click the picture to add a note, or press Add a note and move the pin with the arrow keys." }
