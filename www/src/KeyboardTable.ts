import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { keysOf, spokenKeys } from "../../src/Kbd.ts"
import { keyboardOf } from "./keymaps.ts"

// A component page's Keyboard section: a table of keys and what they do, from keyboard.ts.

const placeholder: Readonly<Record<string, readonly [string, string]>> = {
	letters: ["A–Z", "a letter"],
	digits: ["0–9", "a digit"],
}

const Combo = <M>(h: Html.H<M>, combo: string) => {
	const special = placeholder[combo]
	if (special !== undefined) return h.kbd.children(h.span.attrs({ "aria-hidden": "true" }).children(special[0]), h.span.attrs({ class: "visually-hidden" }).children(special[1]))
	// written as on Windows and Linux; the note under the table gives the Mac's keys
	const caps = keysOf(combo, { mac: false })
	return h.kbd.attrs({ dir: "ltr" }).children(
		...caps.flatMap((key, i) => (i === 0 ? [h.kbd.attrs({ "aria-hidden": "true" }).children(key.cap)] : [h.span.attrs({ "aria-hidden": "true" }).children("+"), h.kbd.attrs({ "aria-hidden": "true" }).children(key.cap)])),
		h.span.attrs({ class: "visually-hidden" }).children(spokenKeys(combo, { mac: false })),
	)
}

export const KeyboardTable = Html.component({
	name: "KeyboardTable",
	props: Schema.Struct({ slug: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: ({ model }) => model,
	view: (h) => {
		const rows = keyboardOf(h.props.slug) ?? []
		const mod = rows.some((row) => row.keys.some((k) => /(^|\+)(mod|alt)\+/u.test(k)))
		return h.section.attrs({ id: "keyboard", class: "doc-section" }).children(
			h.h2.children("Keyboard"),
			h.div.attr("class", "table-scroll").children(
				h.table.attr("class", "api-table keyboard-table").children(
					h.thead.children(h.tr.children(h.th.attr("scope", "col").children("Keys"), h.th.attr("scope", "col").children("Does"))),
					h.tbody.children(rows.map((row) =>
						h.tr.key(`${row.keys.join(" ")}:${row.does}`).children(
							h.td.attr("class", "keyboard-keys").children(...row.keys.flatMap((combo, i) => (i === 0 ? [Combo(h, combo)] : [" ", Combo(h, combo)]))),
							h.td.children(row.does),
						))),
				),
			),
			mod && h.p.attr("class", "keyboard-note").children("On a Mac, Ctrl is ⌘ and Alt is ⌥. Left and Right trade places in right-to-left text."),
		)
	},
})
