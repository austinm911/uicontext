import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AgentAvatar } from "../../../kit/AgentEditor.ts"
import { sx } from "../../../Sx.ts"
import { color, font, motion, radius, space } from "../../../tokens.stylex.ts"
import type { Bot } from "../domain/Bot.ts"

// The sidebar's bots: each one a link to its chat, with a star that makes it the primary bot. The
// primary bot's star is filled; exactly one bot is primary, so its star can't be turned off.

const styles = stylex.create({
	head: { display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: space.md, paddingBlock: space.xs,
		color: color.faint, fontSize: font.xs, fontWeight: 500 },
	list: { display: "flex", flexDirection: "column", gap: space.xxs, margin: 0, padding: 0, listStyle: "none" },
	row: { position: "relative", display: "flex", alignItems: "center", borderRadius: radius.md,
		backgroundColor: { default: "transparent", ":hover": color.hover } },
	rowCurrent: { backgroundColor: { default: color.selected, ":hover": color.selected } },
	link: { display: "flex", alignItems: "center", gap: space.md, flexGrow: 1, minWidth: 0, minHeight: 36, paddingInlineStart: space.sm, paddingInlineEnd: 36,
		borderRadius: radius.md, color: { default: color.muted, ":hover": color.fg }, textDecoration: "none", fontSize: font.sm, fontWeight: 500,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2 },
	linkCurrent: { color: color.fg },
	name: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	star: { position: "absolute", insetInlineEnd: space.xs, display: "grid", placeItems: "center", width: 28, height: 28, padding: 0, borderWidth: 0,
		borderRadius: radius.sm, backgroundColor: { default: "transparent", ":hover": color.hover }, cursor: "pointer",
		color: { default: color.faint, ":hover": color.fg }, transitionProperty: "color", transitionDuration: motion.fast,
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
	starOn: { color: { default: "#f59e0b", ":hover": "#f59e0b" }, cursor: "default" },
})

const Star = <M>(h: Html.H<M>, filled: boolean) => h.svg.attrs({
	width: "15", height: "15", viewBox: "0 0 24 24", fill: filled ? "currentColor" : "none", stroke: "currentColor", "stroke-width": "1.65",
	"stroke-linejoin": "round", "aria-hidden": "true",
}).children(h.path.attr("d", "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"))

export const BotList = <M>(h: Html.H<M>, options: {
	readonly bots: ReadonlyArray<Bot>
	readonly current: string | undefined
	readonly href: (bot: string) => string
	readonly star: (bot: string) => M
	/** the bot a star is being saved for */
	readonly starring: string | null
}) => h.div.children(
	h.div.attrs(sx(styles.head)).children("Bots"),
	h.ul.attrs({ "aria-label": "Bots", ...sx(styles.list) }).children(options.bots.map((bot) => {
		const current = bot.id === options.current
		const primary = options.starring === null ? bot.primary : options.starring === bot.id
		return h.li.key(bot.id).attrs(sx(styles.row, current && styles.rowCurrent)).children(
			h.a.attrs({ href: options.href(bot.id), "aria-current": current ? "page" : undefined, ...sx(styles.link, current && styles.linkCurrent) }).children(
				AgentAvatar(h, { id: bot.id, name: bot.name }, "sm"),
				h.span.attrs(sx(styles.name)).children(bot.name),
			),
			h.button.attrs({
				type: "button",
				"aria-pressed": String(primary),
				"aria-label": primary ? `${bot.name} is the primary bot` : `Make ${bot.name} the primary bot`,
				title: primary ? "Primary bot" : "Make primary",
				...sx(styles.star, primary && styles.starOn),
			}).on("click", options.star(bot.id)).children(Star(h, primary)),
		)
	})),
)
