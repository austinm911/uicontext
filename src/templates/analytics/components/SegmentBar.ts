import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../Button.ts"
import { Menu } from "../../../Menu.ts"
import { sx } from "../../../Sx.ts"
import { color, font, space } from "../../../tokens.stylex.ts"
import { type Dimension, dimensionLabel, dimensions, type Segment } from "../domain/Analytics.ts"

// The segment every report is narrowed to: one chip per filter, each a menu of its values, and
// "Add filter" for the rest. Values within a filter are either-or; filters are and.

const styles = stylex.create({
	bar: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: space.sm, minWidth: 0 },
	label: { color: color.faint, fontSize: font.xs, fontWeight: 500, marginInlineEnd: space.xs },
})

export interface SegmentBarOptions<M> {
	readonly segment: Segment
	/** a value asked on or off */
	readonly toggle: (dimension: Dimension, value: string, on: boolean) => M
	readonly remove: (dimension: Dimension) => M
	readonly clear: M
}

const summary = (values: ReadonlyArray<string>) =>
	values.length <= 2 ? values.join(" or ") : `${values[0]} or ${values.length - 1} more`

/** The segment as chips, with Add filter and Clear. */
export const SegmentBar = <M>(h: Html.H<M>, options: SegmentBarOptions<M>) => {
	const { segment } = options
	const active = segment.filter((f) => f.values.length > 0)
	const valueOf = (pick: string) => {
		const at = pick.indexOf(":")
		return { dimension: pick.slice(0, at) as Dimension, value: pick.slice(at + 1) }
	}
	const checks = (id: Dimension) => {
		const chosen = segment.find((f) => f.dimension === id)?.values ?? []
		return dimensions.find((d) => d.id === id)!.values.map((value) => ({ _tag: "Checkbox" as const, value: `${id}:${value}`, label: value, checked: chosen.includes(value) }))
	}
	const toggled = ({ value, checked }: { readonly value: string; readonly checked: boolean }) => {
		const pick = valueOf(value)
		return options.toggle(pick.dimension, pick.value, checked)
	}
	return h.div.attrs({ role: "group", "aria-label": "Segment", ...sx(styles.bar) }).children(
		h.span.attrs(sx(styles.label)).children("Segment"),
		active.map((f) => Menu(h, {
			key: `chip:${f.dimension}`,
			props: {
				label: `${dimensionLabel(f.dimension)} is ${summary(f.values)}`,
				size: "sm",
				entries: [...checks(f.dimension), { _tag: "Separator" }, { _tag: "Item", value: `remove:${f.dimension}`, label: "Remove filter" }],
			},
			onEmit: {
				Toggled: toggled,
				Picked: ({ value }) => (value.startsWith("remove:") ? options.remove(value.slice(7) as Dimension) : undefined),
				PickedRadio: () => undefined,
			},
		})),
		Menu(h, {
			key: "add",
			props: {
				label: active.length === 0 ? "All users · Add filter" : "Add filter",
				size: "sm",
				emphasis: "ghost",
				entries: dimensions.filter((d) => !active.some((f) => f.dimension === d.id)).map((d) => ({ _tag: "Submenu" as const, value: d.id, label: d.label, entries: checks(d.id) })),
				disabled: active.length === dimensions.length,
			},
			onEmit: { Toggled: toggled, Picked: () => undefined, PickedRadio: () => undefined },
		}),
		active.length > 0 && Button(h, { size: "sm", emphasis: "ghost" }).on("click", options.clear).children("Clear"),
	)
}
