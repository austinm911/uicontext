import * as stylex from "@stylexjs/stylex"
import { touchArea } from "./touch.stylex.ts"

// A small control a finger can still hit. On a coarse pointer an invisible ::after grows its hit area
// to 44×44px around its middle; what's drawn stays the same size. Put `touch.target` before the
// control's own styles: it makes the control `position: relative`, which a positioned control
// overrides. Keep neighbours 44px apart, middle to middle, or one takes the other's taps.

export const touch = stylex.create({
	target: {
		position: { default: null, "@media (pointer: coarse)": "relative" },
		"::after": {
			content: { default: null, "@media (pointer: coarse)": '""' },
			position: "absolute",
			insetInline: touchArea.reach,
			insetBlock: touchArea.reach,
		},
	},
})
