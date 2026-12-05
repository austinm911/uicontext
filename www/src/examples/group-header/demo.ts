import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { GroupHeader } from "../../../../src/GroupHeader.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, density, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	box: { inlineSize: "min(100%, 30rem)", blockSize: 320, overflowY: "auto", overscrollBehavior: "contain", borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.app },
	rows: { margin: 0, padding: 0, listStyle: "none" },
	row: { display: "flex", alignItems: "baseline", gap: space.md, paddingBlock: space.sm, paddingInline: space.md, fontSize: font.sm, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	title: { flexGrow: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	due: { flexShrink: 0, fontSize: font.xs, color: color.muted, fontVariantNumeric: "tabular-nums" },
	done: { color: color.muted, textDecorationLine: "line-through" },
	add: { paddingInline: space.sm, minBlockSize: density.control, minInlineSize: { default: 0, "@media (pointer: coarse)": density.control }, borderWidth: 0, borderRadius: corner.tag, backgroundColor: "transparent", color: color.muted, fontFamily: "inherit", fontSize: font.xs, cursor: "pointer" },
})

const groups = [
	{ id: "overdue", title: "Overdue", tone: "danger" as const, tasks: [["Send the Q4 renewal quote to Northwind", "28 Nov"], ["Review the security questionnaire", "1 Dec"], ["Call back Harborview Supply about seats", "2 Dec"]] },
	{ id: "today", title: "Today", tasks: [["Prep the pricing review deck", "4 Dec"], ["Reply to Priya on the SSO question", "4 Dec"], ["Update the Billing migration status", "4 Dec"], ["Book the offsite venue", "4 Dec"]] },
	{ id: "week", title: "This week", tasks: [["Interview: senior designer", "5 Dec"], ["1:1 with Tomás", "6 Dec"], ["Close out November expenses", "7 Dec"]] },
	{ id: "done", title: "Done", tasks: [["Ship the onboarding checklist", "3 Dec"], ["Merge the invoice PDF fix", "3 Dec"], ["Archive the old help center", "2 Dec"], ["Sign the Halvorsen & Co order form", "1 Dec"], ["Draft the hiring plan", "30 Nov"]] },
] as const

const Message = UiSchema.TaggedEnum({ Toggled: { id: Schema.String } })

// a task list: each group's header sticks while its rows scroll under it, and folds the group
export const TaskGroups = Html.component({
	name: "TaskGroups",
	model: Schema.Struct({ closed: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ closed: ["done"] }),
	update: { Toggled: ($, { id }) => $.evolve({ closed: (list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]) }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.box)).children(
			groups.map((g) => {
				const open = !model.closed.includes(g.id)
				return h.section.key(g.id).children(
					GroupHeader(h, {
						title: g.title,
						count: g.tasks.length,
						...("tone" in g ? { tone: g.tone } : {}),
						sticky: true,
						open,
						onToggle: Message.Toggled({ id: g.id }),
						controls: `tasks-${g.id}`,
						end: h.button.attrs({ type: "button", "aria-label": `Add a task to ${g.title}`, ...sx(styles.add) }).children("Add"),
					}),
					h.ul.attrs({ id: `tasks-${g.id}`, hidden: open ? undefined : "", ...sx(styles.rows) }).children(
						g.tasks.map(([title, due]) =>
							h.li.key(title).attrs(sx(styles.row)).children(
								h.span.attrs({ dir: "auto", ...sx(styles.title, g.id === "done" && styles.done) }).children(title),
								h.span.attrs(sx(styles.due)).children(due),
							)),
					),
				)
			}),
		),
})

export const example = { title: "Sticky groups that fold" }
