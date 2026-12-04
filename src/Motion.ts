import * as stylex from "@stylexjs/stylex"
import { motion } from "./tokens.stylex.ts"

// Shared motion, so every menu and popover grows and leaves the same way.

const keyed: ReadonlySet<string> = new Set(["input-change", "input-clear", "list-navigation", "escape-key", "focus-out"])

/**
 * Whether a combobox opened or closed from the keyboard (typing, arrows, Escape, Tab away), so its
 * popup should skip the animation: set `data-instant` on it when this is true.
 */
export const keyedChange = (reason: string): boolean => keyed.has(reason)

export const motionStyles = stylex.create({
	/**
	 * A kit menu or popover's popup: it grows from its trigger, leaves faster than it came, and doesn't
	 * animate at all when the keyboard opened or closed it (`data-instant`).
	 */
	popup: {
		transformOrigin: "var(--transform-origin, top left)",
		opacity: { default: 1, ":is([data-starting-style], [data-ending-style])": 0 },
		transform: { default: "none", ":is([data-starting-style], [data-ending-style])": `scale(${motion.pop})` },
		transitionProperty: "opacity, transform",
		transitionDuration: {
			default: motion.enter,
			":is([data-ending-style]:not([data-instant]))": motion.exit,
			":is([data-instant])": "0s",
		},
		transitionTimingFunction: motion.easeOut,
	},
})
