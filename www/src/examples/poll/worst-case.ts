import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Poll, type PollSpec } from "../../../../src/Poll.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { christopher, germanLabel, longTitle, worstNow } from "../_shared/worst-data.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.lg, inlineSize: "min(100%, 32rem)" } })

const now = Date.parse(worstNow)

// ten choices, one a whole sentence and one a German word with nowhere to break; a million votes
const big: PollSpec = {
	id: "worst-big",
	question: `Which should we fix first: “${longTitle}”, or one of these?`,
	choices: [
		{ id: "long", label: longTitle },
		{ id: "german", label: germanLabel },
		{ id: "x", label: "X" },
		{ id: "emoji", label: "🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊" },
		{ id: "cjk", label: "发票模板" },
		...Array.from({ length: 5 }, (_, i) => ({ id: `c${i}`, label: `Option ${i + 6}` })),
	],
	multiple: true,
	anonymous: true,
	closesAt: "2027-12-31T23:59:00Z",
	author: christopher.name,
}
const bigCounts: Record<string, number> = { long: 1_284_000, german: 99_999, x: 1, emoji: 0, cjk: 1_284_000 }

// right to left, closed with no votes at all
const empty: PollSpec = {
	id: "worst-empty",
	question: "أين نتناول الغداء يوم الجمعة؟",
	choices: [
		{ id: "a", label: "مطعم المعكرونة" },
		{ id: "b", label: "الطلب إلى المكتب" },
	],
	multiple: false,
	anonymous: false,
	closesAt: "2026-11-30T12:00:00Z",
	author: "عبد الرحمن",
}

export const PollWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		Poll(h, {
			key: "worst-big",
			props: { poll: big, counts: bigCounts, voters: 1_500_000, mine: ["long", "x"], canClose: true, now, locale: "en-US" },
		}),
		Poll(h, { key: "worst-empty", props: { poll: empty, counts: {}, voters: 0, mine: [], now, locale: "ar" } }),
	)

export const example = { title: "Worst case" }
