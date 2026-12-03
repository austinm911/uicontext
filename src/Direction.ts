import { DirectionProvider } from "@effect/ui-kit"
import * as stylex from "@stylexjs/stylex"

// Reading direction for the components that handle Left and Right themselves. Wrap a right-to-left app,
// or one region of a page, in the kit's `DirectionProvider` and set `dir` on the same element:
//
//   DirectionProvider(h, { props: { direction: "rtl" }, view: () => h.main.attr("dir", "rtl").children(...) })
//
// Each component reads the nearest provider through `reads: { direction }` and turns the arrow it got
// into the one meant in reading order, so Left moves forward in Arabic or Hebrew as Right does in English.
// Layout needs no provider: styles name sides by reading direction and follow `dir`.

/** The `reads` entry for the nearest `DirectionProvider`, if any. */
export const direction = { owner: DirectionProvider, optional: true } as const

type Provided = { readonly direction: "ltr" | "rtl" } | undefined

export const isRtl = (provided: Provided): boolean => provided?.direction === "rtl"

/**
 * The arrow in reading order: in right-to-left text Left and Right trade places, so a handler written
 * for "ArrowRight is next" holds in both directions. Other keys pass through.
 */
export const inlineKey = (key: string, provided: Provided): string =>
	!isRtl(provided) ? key : key === "ArrowLeft" ? "ArrowRight" : key === "ArrowRight" ? "ArrowLeft" : key

const styles = stylex.create({
	mirror: { scale: { default: null, ":dir(rtl)": "-1 1" } },
})

/**
 * Mirrors an icon that points along the line (a chevron, an arrow, Back) in right-to-left text.
 * Leave icons that mean the same either way alone: play, check, search.
 */
export const mirrorInRtl = styles.mirror
