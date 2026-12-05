import { Component, Mount } from "effect/ui"
import { Positioning } from "effect/ui/kit"
import * as stylex from "@stylexjs/stylex"
import { Schema, Stream } from "effect"

// CSS anchor positioning ties a popup to the element it belongs to. The anchor's view names it
// (`anchorName(id)`) and the popup's view points at the name (`anchoredTo(id)`), so both are in the
// server HTML and no mount reaches into another component's node. Where the browser has no anchor
// positioning, `followAnchor` places the popup with the kit's Positioning instead.
//
//   h.button.attrs({ popovertarget: "share", ...sx(styles.button, anchorName("share")) })
//   h.div.popover("auto", open).attrs(sx(styles.popup, anchoredTo("share"))).onMount(followAnchor('[popovertarget="share"]', { side: "bottom", align: "start" }))

const styles = stylex.create({
	name: (name: string) => ({ anchorName: name }),
	to: (name: string) => ({ positionAnchor: name }),
})

/** The anchor name for an id: a dashed ident, so characters it can't hold become `-`. */
export const anchorFor = (id: string) => `--anchor-${id.replaceAll(/[^a-zA-Z0-9_-]/gu, "-")}`

/** For the anchor: names it, so a popup can point at it with `anchoredTo` and the same id. */
export const anchorName = (id: string) => styles.name(anchorFor(id))

/** For the popup: places it against the element `anchorName` named with the same id. */
export const anchoredTo = (id: string) => styles.to(anchorFor(id))

/** A selector for the element whose attribute `name` is `value`. */
export const withAttr = (name: string, value: string) => `[${name}="${value.replaceAll(/["\\]/gu, "\\$&")}"]`

const supported = () => typeof CSS !== "undefined" && CSS.supports("anchor-name: --a")

const Follow = Mount.makeStream(
	"Anchor.Follow",
	{ args: { track: Positioning.TrackPositionArgs, unless: Schema.optional(Schema.String) } },
	(node: HTMLElement, args, changes) =>
		supported() || (args.unless !== undefined && matchMedia(args.unless).matches)
			? Stream.empty
			: Positioning.trackPosition(node, args.track, Stream.map(changes, (next) => next.track)).pipe(Stream.drain),
)

/**
 * Where CSS anchor positioning is missing, places the popup against the element `selector` matches,
 * with the kit's Positioning, and keeps it there while the page scrolls. `unless` is a media query
 * under which the popup's own styles place it (a sheet on a phone).
 */
export const followAnchor = (
	selector: string,
	options: Omit<Positioning.PositionerOptions, "side"> & { readonly side: Positioning.Side; readonly unless?: string },
) => {
	const { unless, ...placement } = options
	const track = Positioning.trackArgs({ positionMethod: "fixed", ...placement }, { side: options.side, anchorSelector: selector })
	return Follow(unless === undefined ? { track } : { track, unless }).pipe(Mount.map(() => Component.noop))
}
