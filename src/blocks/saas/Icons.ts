import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../Sx.ts"
import { mirrorInRtl } from "../../Direction.ts"
import { icon } from "../../tokens.stylex.ts"

// The line icons the app screens share, drawn on a 24-unit grid with a 1.75 stroke so they stay
// crisp from 14px to 48px. Decorative: the text beside each one carries the meaning.

const paths = {
	mail: ["M4 6h16v12H4z", "m4 7 8 6 8-6"],
	lock: ["M6 11h12v9H6z", "M8.5 11V8a3.5 3.5 0 0 1 7 0v3"],
	key: ["M14.5 9.5a4 4 0 1 1-1.2-2.8", "M13.3 6.7 20 13.5 18 15.5M17 12.5l-2 2"],
	shield: ["M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z", "m9 12 2 2 4-4"],
	passkey: ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7", "M3 20a6 6 0 0 1 10.5-4", "M17.5 13a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M17.5 18v3M17.5 20h1.5"],
	building: ["M5 21V5l7-2v18M12 8h7v13", "M8 8h1M8 12h1M8 16h1M15 12h1M15 16h1M3 21h18"],
	check: ["m5 12.5 4.5 4.5L19 7.5"],
	copy: ["M9 9h11v11H9z", "M5 15H4V4h11v1"],
	download: ["M12 4v11", "m7 10 5 5 5-5", "M5 20h14"],
	bell: ["M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z", "M10 20.5a2.2 2.2 0 0 0 4 0"],
	user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8", "M4 21a8 8 0 0 1 16 0"],
	users: ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7", "M2.5 20a6.5 6.5 0 0 1 13 0", "M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6.5 6.5 0 0 1 3.5 6"],
	card: ["M3 6h18v12H3z", "M3 10h18M7 15h4"],
	alert: ["M12 4 2.5 20h19z", "M12 10v4.5M12 17.5v.01"],
	info: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18", "M12 11v5.5M12 7.5v.01"],
	offline: ["M3 3l18 18", "M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 4-2.5M19 13a10 10 0 0 0-2.3-1.7M2 9.5a15 15 0 0 1 4.5-3M22 9.5A15 15 0 0 0 10.5 5", "M12 20h.01"],
	wrench: ["M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 1-2-2", "M14.5 6.5 17 4"],
	search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14", "m20 20-4-4"],
	arrowLeft: ["M19 12H5", "m11 6-6 6 6 6"],
	arrowRight: ["M5 12h14", "m13 6 6 6-6 6"],
	plus: ["M12 5v14M5 12h14"],
	minus: ["M5 12h14"],
	trash: ["M4 7h16M10 11v6M14 11v6", "M6 7l1 13h10l1-13M9 7V4h6v3"],
	x: ["M6 6l12 12M18 6 6 18"],
	sparkle: ["M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"],
	folder: ["M3 6h6l2 2h10v11H3z"],
	file: ["M6 3h8l4 4v14H6z", "M14 3v4h4"],
	compass: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18", "m15.5 8.5-2 5-5 2 2-5z"],
	refresh: ["M20 11a8 8 0 0 0-14.5-4.5L4 8", "M4 4v4h4", "M4 13a8 8 0 0 0 14.5 4.5L20 16", "M20 20v-4h-4"],
	globe: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18", "M3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9"],
	laptop: ["M5 5h14v10H5z", "M3 19h18"],
	phone: ["M8 3h8v18H8z", "M11.5 18h1"],
	eye: ["M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6"],
	eyeOff: ["M3 3l18 18", "M10.5 6.2A9 9 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.6 3.3M6.6 7.6C4 9.3 2.5 12 2.5 12s3.5 6 9.5 6c1.6 0 3-.4 4.3-1", "M9.9 9.9a3 3 0 0 0 4.2 4.2"],
	chat: ["M4 5h16v11H9l-5 4z"],
	at: ["M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z", "M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1"],
	tag: ["M3 12V3h9l9 9-9 9z", "M7.5 7.5h.01"],
	logOut: ["M15 4h4v16h-4", "M10 8l-4 4 4 4M6 12h10"],
	chevronRight: ["m9 6 6 6-6 6"],
	chevronDown: ["m6 9 6 6 6-6"],
	receipt: ["M6 3h12v18l-3-2-3 2-3-2-3 2z", "M9 8h6M9 12h6"],
	link: ["M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1", "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"],
	inbox: ["M3 13h5l1.5 3h5L16 13h5", "M3 13 6 5h12l3 8v6H3z"],
	menu: ["M4 7h16M4 12h16M4 17h16"],
	bolt: ["M13 3 5 13.5h6L10 21l8-10.5h-6z"],
	chart: ["M4 4v16h16", "M8 15v-3M12 15V8M16 15v-5"],
	layers: ["m12 4 9 4.5-9 4.5-9-4.5z", "m3 13 9 4.5 9-4.5"],
	plug: ["M9 3v5M15 3v5", "M6 8h12v3a6 6 0 0 1-12 0z", "M12 17v4"],
	clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18", "M12 7v5l3 2"],
	branch: ["M6 3v12", "M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6", "M18 9a9 9 0 0 1-9 9"],
	calendar: ["M4 6h16v14H4z", "M4 10h16M8 3v4M16 3v4"],
	code: ["m8 8-5 4 5 4M16 8l5 4-5 4", "m14 5-4 14"],
	arrowUpRight: ["M7 17 17 7", "M8 7h9v9"],
	list: ["M9 6h11M9 12h11M9 18h11", "M4.5 6h.01M4.5 12h.01M4.5 18h.01"],
	webhook: ["M9 12a3 3 0 1 1 3 3H6", "M6 15a3 3 0 1 0 3 3", "M12 9 15 4a3 3 0 1 1 2 5.5", "M15 15h3a3 3 0 1 1-2.5 4.7"],
} as const

export type IconName = keyof typeof paths

/** Whether `name` is one of these icons: for icon names that arrive as data. */
export const isIconName = (name: string): name is IconName => Object.hasOwn(paths, name)

const styles = stylex.create({
	icon: {
		flexShrink: 0,
		fill: "none",
		stroke: "currentColor",
		strokeWidth: `calc(${icon.stroke} * 1.75 / 1.5)`,
		strokeLinecap: "round",
		strokeLinejoin: "round",
	},
})

// icons that point along the line turn around in right-to-left text
const alongLine: ReadonlySet<IconName> = new Set(["arrowLeft", "arrowRight", "chevronRight"])

/** A line icon at `size` px, hidden from assistive technology. */
export const Icon = <M>(h: Html.H<M>, name: IconName, size = 16) =>
	h.svg
		.attrs({ width: String(size), height: String(size), viewBox: "0 0 24 24", "aria-hidden": "true", ...sx(styles.icon, alongLine.has(name) && mirrorInRtl) })
		.children(paths[name].map((d) => h.path.attrs({ d })))
