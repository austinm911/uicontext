import { Component } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Skeleton } from "../../../kit/States.ts"
import { sx } from "../../../Sx.ts"
import { color, font, radius, shadow, space } from "../../../tokens.stylex.ts"
import { frame } from "../../shared/Frame.ts"
import { ListAgenda } from "../queries/ListAgenda.ts"
import { AssistantLive } from "../services/Assistant.ts"

// Today's calendar, as a card. It reads the agenda query, so an approved move shows here at once.

export const listStyles = stylex.create({
	section: { display: "grid", gap: space.md, minWidth: 0 },
	title: { margin: 0, fontSize: font.sm, fontWeight: 600, letterSpacing: "-0.01em" },
	items: { margin: 0, padding: 0, listStyle: "none", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: radius.lg,
		backgroundColor: color.panel, boxShadow: shadow.sm, overflow: "hidden" },
	item: { display: "flex", alignItems: "center", gap: space.md, minWidth: 0, padding: space.lg,
		borderBottomWidth: { default: 0, ":not(:last-child)": 1 }, borderBottomStyle: "solid", borderBottomColor: color.line },
	time: { flexGrow: 0, flexShrink: 0, flexBasis: "4.25rem", color: color.faint, fontSize: font.xs, fontVariantNumeric: "tabular-nums" },
	name: { color: color.fg, fontSize: font.sm, fontWeight: 500, overflowWrap: "anywhere" },
})

export const AgendaNoDeps = Html.component({
	name: "Agenda",
	model: Schema.Struct({}),
	message: Schema.Never,
	queries: { agenda: { query: ListAgenda, args: () => ({}) } },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	view: (h) => h.section.attrs(sx(listStyles.section)).children(
		h.h3.attrs(sx(listStyles.title)).children("Calendar"),
		AsyncResult.isSuccess(h.queries.agenda)
			? h.ul.attrs({ "aria-label": "Calendar events", ...sx(listStyles.items) }).children(h.queries.agenda.value.map((event) =>
				h.li.key(event.id).attrs(sx(listStyles.item)).children(
					h.span.attrs(sx(listStyles.time)).children(event.time),
					h.div.children(h.div.attrs(sx(listStyles.name)).children(event.title), h.p.attrs(sx(frame.hint)).children(event.detail)),
				)))
			: Skeleton(h, { label: "Loading the calendar", shape: "rows", count: 3 }),
	),
})

export const Agenda = AgendaNoDeps.pipe(Component.provide(ListAgenda.layer.pipe(Layer.provide(AssistantLive))))
