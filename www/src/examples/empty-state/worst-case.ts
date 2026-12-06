import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"
import { EmptyState, ErrorBanner } from "../../../../src/States.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-data.ts"

// a narrow panel: a long title and hint, a German action, an address with nowhere to break, Arabic,
// a compact one with a title alone, and a banner whose sentence runs long
const styles = stylex.create({
	stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 300px)" },
	panel: { padding: space.lg, borderRadius: corner.card, backgroundColor: color.panel, boxShadow: `inset 0 0 0 1px ${color.line}` },
})

const copy = {
	NotAMember: {
		sentence: `You don't have access to “${longTitle}”.`,
		nextStep: `Ask its owner, ${longEmail}, to add you to Northwind Industries Holdings.`,
		action: "Request access",
		tone: "neutral" as const,
	},
}

export const EmptyStateWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		h.div.key("long").attrs(sx(styles.panel)).children(EmptyState(h, {
			icon: "🗂️",
			title: `No results for “${germanLabel}”`,
			hint: `Nothing in the 1,284 projects shared with ${longEmail} matches. Try fewer words, or search archived projects too.`,
			actions: [Button(h, { tone: "primary" }).children(germanLabel)],
		})),
		h.div.key("rtl").attrs(sx(styles.panel)).children(EmptyState(h, {
			title: "لا توجد مهام بعد",
			hint: "ستظهر المهام هنا عند إضافتها.",
		})),
		h.div.key("compact").attrs(sx(styles.panel)).children(EmptyState(h, { density: "compact", title: "0" })),
		ErrorBanner(h, { key: "banner", props: { agentId: "worst-case-error", rejection: "NotAMember", copy, dismissible: true, urgent: false } }),
	)

export const example = { title: "Worst case" }
