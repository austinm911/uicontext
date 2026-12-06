import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { refused } from "../../../../src/domain/Outcome.ts"
import { UsageLimit, UsageMeter } from "../../../../src/Usage.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel } from "../_shared/worst-case.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 320px)", display: "flex", flexDirection: "column", gap: space.lg } })

// far over the limit with a long label, scope and note; a limit of 0; one long German word; a
// billion with nothing to count against; a limit of 1 with all of it held; a refused change
export const UsageWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		UsageMeter(h, {
			label: "AI credits used by agents acting for members",
			scope: "#northwind-procurement-escalations-and-vendor-disputes",
			used: 1_284_330,
			limit: 20_000,
			unit: "credits",
			period: "this billing period",
			held: 99_999,
			resets: "Resets Dec 31, 2099",
			atLimit: "New runs pause until an owner of Northwind Industries Holdings raises the limit. Work already running finishes, and agents tell the people they act for.",
		}),
		UsageMeter(h, { label: "Seats", used: 0, limit: 0, unit: "seats" }),
		UsageMeter(h, { label: germanLabel, used: 812, limit: 1_000, unit: "Benachrichtigungen", period: "diesen Monat" }),
		UsageMeter(h, { label: "Webhook calls", used: 9_876_543_210, limit: null, unit: "calls" }),
		UsageMeter(h, { label: "🎉 Exports", used: 0, limit: 1, unit: "exports", held: 1 }),
		UsageLimit(h, {
			props: {
				agentId: "usage-worst-limit",
				label: "Monthly spend",
				used: 1_284_330.75,
				limit: 1_000_000,
				unit: "USD",
				period: "this month",
				can: ["edit", "clear"],
				min: 100,
				max: 10_000_000,
				note: "A new limit applies to the next run, in every workspace of Northwind Industries Holdings.",
				outcome: refused("limit", "Only owners can raise the limit above 1,000,000 USD, and Aleksandra Wiśniewska-Kowalczyk has to approve it."),
			},
		}),
	)

export const example = { title: "Worst case" }
