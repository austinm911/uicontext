import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { ChartDatum } from "../../../../src/charts/Data.ts"
import { Funnel } from "../../../../src/charts/Funnel.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	cases: { display: "grid", gap: space.xl, inlineSize: "100%" },
	case: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// millions at the top, one at the bottom, a step that grows, long names and one without spaces
const steep: ReadonlyArray<ChartDatum> = [
	{ id: "visited", label: "Visited the pricing page from a search, an ad or a newsletter link", value: 48_213_904 },
	{ id: "started", label: "Started a trial", value: 1_284 },
	{ id: "invited", label: "Invited a teammate from https://example.com/workspaces/acme/settings/members", value: 2_871 },
	{ id: "connected", label: "王秀英", value: 12 },
	{ id: "rtl", label: "ربط المستودع", value: 1 },
	{ id: "paid", label: "Upgraded to the legacy annual enterprise agreement", value: 0 },
]

// nothing came in, so every share is of zero
const empty: ReadonlyArray<ChartDatum> = [
	{ id: "visited", label: "Visited pricing", value: 0 },
	{ id: "started", label: "Started a trial", value: 0 },
	{ id: "paid", label: "Upgraded to paid", value: 0 },
]

// Millions down to zero with a step that grows, every step zero, and a single step.
export const FunnelWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.cases)).children(
		h.section.key("steep").attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children("Millions down to zero"), Funnel(h, { label: "Trial to paid, all time", steps: steep })),
		h.section.key("empty").attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children("Every step zero"), Funnel(h, { label: "Trial to paid, today", steps: empty })),
		h.section.key("one").attrs(sx(styles.case)).children(h.p.attrs(sx(styles.label)).children("One step"), Funnel(h, { label: "Signups", steps: [{ id: "j", label: "J", value: 1 }] })),
	)

export const example = { title: "Worst case" }
