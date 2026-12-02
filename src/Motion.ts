import * as stylex from "@stylexjs/stylex"
import { motion } from "./tokens.stylex.ts"

// Shared motion, so every menu and popover grows and leaves the same way.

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
