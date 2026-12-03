import * as stylex from "@stylexjs/stylex"

/** A message row: its quick actions and checkbox show while the pointer is on it or focus is in it. */
export const rowMarker = stylex.defineMarker()

/** A row's link: the row draws its focus ring when the link has keyboard focus. */
export const linkMarker = stylex.defineMarker()
