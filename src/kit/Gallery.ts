import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import * as Agent from "../agent/Agent.ts"
import { Item, Property, RecordViewEvents, ViewInput, viewOf, visibleFields } from "../domain/Record.ts"
import { sx } from "../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../tokens.stylex.ts"
import { filterItems } from "./Filter.ts"
import { formatValue, sortItems, ValueView } from "./Property.ts"
import { Empty, Skeleton } from "./States.ts"

// K-GALLERY: records as cards (a database's gallery view). Each card is the record's title, an
// optional cover image (`view.cover`: an image URL, or the first of a files field), and its first
// few visible fields, every kind as it reads in a cell. `view.filter`, `view.sort` and
// `view.hidden` choose, order and trim the cards. The title links to the record or is a button
// that asks to open it. The card is read-only here; the record's page is where it's edited.
// Agents see the cards and open one by id.

export const GalleryProps = Schema.Struct({
	/** what these records are, for screen readers and agents: "Projects" */
	label: Schema.String,
	/** the records to show as cards */
	records: Schema.Array(Item),
	/** the fields a card may show, in order; the title is the record's own */
	fields: Schema.Array(Property),
	/** how records show: `cover` is the image field, with `filter`, `sort`, `hidden` and `order` */
	view: Schema.optional(ViewInput),
	/** how many fields a card shows (with or without a value); 4 by default */
	cardFields: Schema.optional(Schema.Number),
	/** shows placeholder cards while the records load */
	loading: Schema.optional(Schema.Boolean),
	/** what to say when no card is left to show, with an optional hint */
	empty: Schema.optional(Schema.Struct({ title: Schema.String, hint: Schema.optional(Schema.String) })),
	/** the locale numbers and dates are formatted in; the browser's by default */
	locale: Schema.optional(Schema.String),
	/** this gallery's id for agents, unique on the page; `gallery:<label>` by default */
	agentId: Schema.optional(Schema.String),
})
export type GalleryProps = typeof GalleryProps.Type

// the cards come from props: nothing of its own to keep
const GalleryModel = Schema.Struct({})
type GalleryModel = typeof GalleryModel.Type

export const GalleryMessage =UiSchema.TaggedEnum({
	ActivatedRecord: { item: Schema.String },
})

/** The record-view events: a gallery only asks to open a record. */
export const GalleryEvents = UiSchema.TaggedEnum({ ...RecordViewEvents })

const SNAPSHOT_CARDS = 12

const shownFields = (props: GalleryProps) =>
	visibleFields(props.fields, viewOf(props.view, "gallery"))
		.filter((p) => p.key !== props.view?.cover)
		.slice(0, Math.max(0, props.cardFields ?? 4))

/** The cards the view's filter lets through, in its order. */
const shownRecords = (props: GalleryProps) => {
	const view = viewOf(props.view, "gallery")
	return sortItems(filterItems(props.records, view.filter, props.fields), props.fields, view.sort, props.locale)
}

export const titleOf = (item: Item) => {
	const title = item.title === "" ? "Unnamed record" : item.title
	return item.prefix === undefined ? title : `${item.prefix} ${title}`
}

const GalleryAgent = Agent.contract({
	component: "Gallery",
	message: GalleryMessage,
	id: (props: GalleryProps) => props.agentId ?? `gallery:${props.label}`,
	label: (_model: GalleryModel, props) => props.label,
	snapshot: {
		schema: Schema.Struct({
			records: Schema.Number,
			shown: Schema.Array(
				Schema.Struct({ id: Schema.String, title: Schema.String, values: Schema.Record(Schema.String, Schema.String) }),
			),
			more: Schema.Number,
		}),
		from: (_model, props) => {
			const records = shownRecords(props)
			return {
			records: records.length,
			shown: records.slice(0, SNAPSHOT_CARDS).map((item) => ({
				id: item.id,
				title: titleOf(item),
				values: Object.fromEntries(
					shownFields(props).map((p) => [p.key, formatValue(p, item.values[p.key], props.locale)]),
				),
			})),
			more: Math.max(0, records.length - SNAPSHOT_CARDS),
			}
		},
	},
	// every card, for page_query, which pages them
	choices: (_model, props) => props.records.map((i) => ({ value: i.id, label: titleOf(i) })),
	actions: {
		ActivatedRecord: {
			description: "Open a record by id (see page_query for every card)",
			check: (_model, props, m: { readonly item: string }) =>
				props.records.some((i) => i.id === m.item) ? undefined : `There's no record ${m.item}.`,
		},
	},
})

const styles = stylex.create({
	grid: {
		display: "grid",
		gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
		gap: space.lg,
		margin: 0,
		padding: space.lg,
		listStyle: "none",
		overflowY: "auto",
		alignContent: "start",
		minHeight: 0,
	},
	cell: { display: "flex", minWidth: 0 },
	card: {
		display: "flex",
		flexDirection: "column",
		gap: space.sm,
		flexGrow: 1,
		minWidth: 0,
		padding: space.md,
		paddingBottom: space.lg,
		borderRadius: radius.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: { default: color.line, ":hover": color.lineStrong },
		backgroundColor: color.overlay,
		color: color.fg,
		fontFamily: "inherit",
		fontSize: "inherit",
		textAlign: "start",
		textDecoration: "none",
		boxShadow: { default: shadow.sm, ":hover": shadow.md },
		transitionProperty: "box-shadow, border-color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
	},
	cover: {
		display: "block",
		width: "100%",
		aspectRatio: "16 / 9",
		objectFit: "cover",
		borderRadius: radius.md,
		backgroundColor: color.raised,
		boxShadow: `inset 0 0 0 1px ${color.line}`,
	},
	title: {
		alignSelf: "start",
		maxWidth: "100%",
		borderWidth: 0,
		padding: 0,
		backgroundColor: "transparent",
		color: color.fg,
		cursor: "pointer",
		fontFamily: "inherit",
		marginInline: space.xs,
		fontWeight: 600,
		fontSize: font.base,
		letterSpacing: "-0.01em",
		textAlign: "start",
		textDecoration: { default: "none", ":hover": "underline" },
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
	},
	field: { display: "flex", flexDirection: "column", gap: space.xxs, minWidth: 0, marginInline: space.xs, fontSize: font.sm },
	fieldLabel: { fontSize: font.xs, color: color.muted },
})

/** Records as cards, each a link to its record. */
export const Gallery = Html.component({
	name: "Gallery",
	props: GalleryProps,
	model: GalleryModel,
	message: GalleryMessage,
	events: GalleryEvents,
}).make({
	init: () => ({}),
	subscriptions: ($) => [GalleryAgent($)],
	update: {
		ActivatedRecord: ($, { item }) =>
			$.props.records.some((i) => i.id === item) ? $.emit(GalleryEvents.RequestedOpen({ item })) : $.model,
	},
	view: (h) => {
		const props = h.props
		const records = shownRecords(props)
		if (props.loading === true && records.length === 0) {
			return Skeleton(h, { label: `Loading ${props.label}`, shape: "block" })
		}
		if (records.length === 0) {
			return Empty(h, props.empty?.hint === undefined
				? { title: props.empty?.title ?? "No records yet" }
				: { title: props.empty.title, hint: props.empty.hint })
		}
		const fields = shownFields(props)
		const coverKey = props.view?.cover
		const cover = coverKey === undefined ? undefined : props.fields.find((p) => p.key === coverKey)
		return h.ul.attrs({ "aria-label": props.label, ...sx(styles.grid) }).children(
			...records.map((item) => {
				const raw = cover === undefined ? undefined : item.values[cover.key]
				const src = Array.isArray(raw) ? raw[0] : raw
				const title = titleOf(item)
				const action = item.href === undefined
					? h.button.attrs({ type: "button", ...sx(styles.title) })
						.on("click", GalleryMessage.ActivatedRecord({ item: item.id })).children(title)
					: h.a.attrs({ href: item.href, ...sx(styles.title) }).children(title)
				const body = [
					typeof src === "string" &&
						src !== "" &&
						h.img.attrs({ src, alt: "", loading: "lazy", decoding: "async", ...sx(styles.cover) }),
					action,
					...fields.map((p) => {
						const value = item.values[p.key]
						return h.span
							.key(p.key)
							.attrs(sx(styles.field))
							.children(
								h.span.attrs(sx(styles.fieldLabel)).children(p.label),
								p.kind === "url" && typeof value === "string" && value !== ""
									? h.a.attrs({ href: value, target: "_blank", rel: "noopener noreferrer", "aria-label": `${value} (${p.label} for ${title})` })
										.children(value.replace(/^https?:\/\//u, ""))
									: ValueView(h, { property: p, value, locale: props.locale }),
							)
					}),
				]
				return h.li
					.key(item.id)
					.attrs(sx(styles.cell))
					.children(h.div.attrs(sx(styles.card)).children(...body))
			}),
		)
	},
})
