import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { formatCount, formatNumber } from "../../../../domain/Format.ts"
import { formatCost, formatTokenCount } from "../../../../kit/TurnFooter.ts"
import { UsageMeter } from "../../../../kit/Usage.ts"
import { sx } from "../../../../Sx.ts"
import { color, corner, density, font, space, stroke } from "../../../../tokens.stylex.ts"
import { budget, models, usageOf, Workspace } from "../../domain/Workspace.ts"
import { workspaceHref } from "../../routes.ts"

// `/usage`: what the agents cost. This month's spend against the plan's budget, tokens and spend by
// model, and the workspaces that cost the most, sorted by cost or by tokens.

const UsagePageProps = Schema.Struct({ workspaces: Schema.Array(Workspace) })
const UsagePageMessage = UiSchema.TaggedEnum({ ClickedSort: { by: Schema.Literals(["cost", "tokens"]) } })

const styles = stylex.create({
	page: { containerType: "inline-size", display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" },
	body: { display: "flex", flexDirection: "column", gap: space.xxl, inlineSize: "100%", maxInlineSize: 960, marginInline: "auto", padding: { default: space.xxl, "@container (max-width: 640px)": space.lg } },
	title: { margin: 0, fontSize: font.xl, fontWeight: 600, letterSpacing: "-0.01em" },
	tiles: { display: "grid", gridTemplateColumns: { default: "repeat(3, minmax(0, 1fr))", "@container (max-width: 560px)": "minmax(0, 1fr)" }, gap: space.md, margin: 0 },
	tile: { display: "flex", flexDirection: "column", gap: space.xs, padding: space.lg, borderRadius: corner.card, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, backgroundColor: color.panel },
	tileLabel: { margin: 0, fontSize: font.xs, color: color.muted, fontFamily: font.mono, textTransform: "uppercase", letterSpacing: "0.06em" },
	tileValue: { margin: 0, fontSize: 26, fontWeight: 600, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.01em" },
	section: { display: "flex", flexDirection: "column", gap: space.md },
	head: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md },
	label: { margin: 0, fontSize: font.xs, fontWeight: 600, color: color.faint, fontFamily: font.mono, textTransform: "uppercase", letterSpacing: "0.06em" },
	rows: { display: "flex", flexDirection: "column", margin: 0, padding: 0, listStyle: "none", borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: `calc(${corner.control} + 4px)`, backgroundColor: color.panel, overflow: "hidden" },
	row: {
		display: "grid",
		gridTemplateColumns: { default: "minmax(0, 1fr) 9rem 6rem minmax(0, 8rem) 5.5rem", "@container (max-width: 640px)": "minmax(0, 1fr) 5.5rem" },
		alignItems: "center",
		columnGap: space.lg,
		minBlockSize: `calc(${density.row} + 8px)`,
		paddingInline: space.lg,
		borderTopWidth: stroke.hairline,
		borderTopStyle: "solid",
		borderTopColor: color.line,
		fontSize: font.sm,
	},
	first: { borderTopWidth: 0 },
	name: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: color.fg, textDecoration: { default: "none", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": "underline" } } },
	archived: { color: color.faint },
	muted: { color: color.muted, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: { default: "block", "@container (max-width: 640px)": "none" } },
	num: { textAlign: "end", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" },
	numWide: { display: { default: "block", "@container (max-width: 640px)": "none" } },
	bar: { blockSize: 6, borderRadius: corner.pill, backgroundColor: color.raised, overflow: "hidden", display: { default: "block", "@container (max-width: 640px)": "none" } },
	fill: { blockSize: "100%", borderRadius: corner.pill, backgroundColor: color.agent },
	modelList: { display: "flex", flexDirection: "column", gap: space.sm, margin: 0, padding: 0, listStyle: "none" },
	models: { display: "grid", gridTemplateColumns: "minmax(0, 10rem) minmax(0, 1fr) 4rem 5rem", alignItems: "center", columnGap: space.lg, fontSize: font.sm },
	sort: { display: "inline-flex", gap: 2, padding: 2, borderRadius: corner.control, backgroundColor: color.raised },
	sortButton: { minBlockSize: `calc(${density.control} - 6px)`, paddingInline: space.md, borderWidth: 0, borderRadius: `calc(${corner.control} - 2px)`, backgroundColor: "transparent", color: color.muted, fontFamily: font.mono, fontSize: font.xs, cursor: "pointer", outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
	sortOn: { backgroundColor: color.panel, color: color.fg, boxShadow: `0 0 0 ${stroke.hairline} ${color.line}` },
	empty: { margin: 0, padding: space.lg, fontSize: font.sm, color: color.muted },
})

export const UsagePage = Html.component({
	name: "UsagePage",
	props: UsagePageProps,
	model: Schema.Struct({ by: Schema.Literals(["cost", "tokens"]) }),
	message: UsagePageMessage,
}).make({
	init: () => ({ by: "cost" as const }),
	update: { ClickedSort: ($, { by }) => $.evolve({ by }) },
	view: (h, model) => {
		const all = h.props.workspaces
		const rows = all.map((w) => ({ w, ...usageOf(w) })).filter((r) => r.tokens > 0).sort((a, b) => (model.by === "cost" ? b.cost - a.cost : b.tokens - a.tokens))
		const total = rows.reduce((s, r) => ({ tokens: s.tokens + r.tokens, cost: s.cost + r.cost }), { tokens: 0, cost: 0 })
		const top = Math.max(...rows.map((r) => (model.by === "cost" ? r.cost : r.tokens)), 1)
		const byModel = models.map((m) => {
			const turns = all.flatMap((w) => w.turns).filter((t) => t.model === m.id)
			return { name: m.name, tokens: turns.reduce((s, t) => s + t.tokens, 0), cost: turns.reduce((s, t) => s + t.cost, 0) }
		})
		return h.div.attrs(sx(styles.page)).children(h.div.attrs(sx(styles.body)).children(
			h.h1.attrs(sx(styles.title)).children("Usage"),
			h.dl.attrs(sx(styles.tiles)).children(
				([["Workspaces", formatNumber(all.length)], ["Est. cost", formatCost(total.cost)], ["Tokens", formatTokenCount(total.tokens)]] as const).map(([label, value]) =>
					h.div.key(label).attrs(sx(styles.tile)).children(h.dt.attrs(sx(styles.tileLabel)).children(label), h.dd.attrs(sx(styles.tileValue)).children(value))),
			),
			UsageMeter(h, { label: "Monthly budget", used: Math.round(total.cost * 100) / 100, limit: budget.dollars, unit: "USD", period: "this month", resets: "Resets Jan 1",
				atLimit: "At the budget, new turns wait until it resets. Running turns finish." }),
			h.section.attrs({ "aria-labelledby": "usage-models", ...sx(styles.section) }).children(
				h.h2.attrs({ id: "usage-models", ...sx(styles.label) }).children("Models"),
				h.ul.attrs({ "aria-label": "Usage by model", ...sx(styles.modelList) }).children(byModel.map((m) => {
					const share = total.tokens === 0 ? 0 : m.tokens / total.tokens
					return h.li.key(m.name).attrs(sx(styles.models)).children(
						h.span.children(m.name),
						h.span.attrs({ "aria-hidden": "true", ...sx(styles.bar) }).children(h.span.attrs({ ...sx(styles.fill), style: `inline-size:${Math.round(share * 100)}%;display:block` })),
						h.span.attrs({ "aria-label": `${Math.round(share * 100)}% of tokens`, ...sx(styles.num) }).children(`${Math.round(share * 100)}%`),
						h.span.attrs(sx(styles.num)).children(formatCost(m.cost)),
					)
				})),
			),
			h.section.attrs({ "aria-labelledby": "usage-workspaces", ...sx(styles.section) }).children(
				h.div.attrs(sx(styles.head)).children(
					h.h2.attrs({ id: "usage-workspaces", ...sx(styles.label) }).children("Workspaces"),
					h.div.attrs({ role: "group", "aria-label": "Sort by", ...sx(styles.sort) }).children((["cost", "tokens"] as const).map((by) =>
						h.button.key(by).attrs({ type: "button", "aria-pressed": `${model.by === by}`, ...sx(styles.sortButton, model.by === by && styles.sortOn) })
							.on("click", UsagePageMessage.ClickedSort({ by })).children(by === "cost" ? "Cost" : "Tokens"))),
				),
				rows.length === 0
					? h.p.attrs(sx(styles.empty)).children("No agent has run yet this month.")
					: h.ul.attrs({ "aria-label": `Workspaces by ${model.by}`, ...sx(styles.rows) }).children(rows.map((r, i) => {
						const value = model.by === "cost" ? r.cost : r.tokens
						return h.li.key(r.w.id).attrs(sx(styles.row, i === 0 && styles.first)).children(
							h.a.attrs({ href: workspaceHref(r.w.id), ...sx(styles.name, r.w.archived && styles.archived) }).children(r.w.title),
							h.span.attrs(sx(styles.muted)).children(r.w.repo),
							h.span.attrs({ title: formatCount(r.tokens, "token"), ...sx(styles.num, styles.numWide) }).children(formatTokenCount(r.tokens)),
							h.span.attrs({ "aria-hidden": "true", ...sx(styles.bar) }).children(h.span.attrs({ ...sx(styles.fill), style: `inline-size:${Math.max(2, Math.round((value / top) * 100))}%;display:block` })),
							h.span.attrs(sx(styles.num)).children(formatCost(r.cost)),
						)
					})),
			),
		))
	},
})
