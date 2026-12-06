import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Suggest } from "../../../../src/Suggest.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { bot, germanLabel, longTitle, worstPeople } from "../_shared/worst-data.ts"

const styles = stylex.create({
	properties: {
		display: "grid",
		gridTemplateColumns: "6.5rem minmax(0, 1fr)",
		alignItems: "center",
		rowGap: space.md,
		columnGap: space.lg,
		inlineSize: "min(100%, 26rem)",
		margin: 0,
	},
	label: { fontSize: font.sm, color: color.muted },
	value: { margin: 0, minWidth: 0 },
})

const [first, ...rest] = worstPeople

// the longest name with every other hard name as alternatives, a project title that runs on,
// a German word with nowhere to break, Arabic, and a long refusal
const rows = [
	{
		key: "assignee",
		field: "Assignee",
		props: {
			value: first ?? { value: "none", label: "No one" },
			alternatives: rest,
			status: "pending" as const,
			reason: `${bot.name} saw that this person changed the invoice template 1,284 times since 3 March, more than anyone else in the workspace.`,
			source: bot.name,
		},
	},
	{
		key: "project",
		field: "Project",
		props: { value: { value: "long", label: longTitle }, status: "auto-applied" as const, source: "Triage", reasonLoading: true },
	},
	{
		key: "label",
		field: germanLabel,
		props: { value: { value: "settings", label: germanLabel }, status: "stale" as const, notice: "Someone changed this property after the suggestion was made, so it no longer applies." },
	},
	{
		key: "rtl",
		field: "الحالة",
		props: { value: { value: "review", label: "قيد المراجعة" }, status: "pending" as const, reason: "تم تحديث الفاتورة قبل ساعة." },
	},
]

export const SuggestionsWorstCase = <M>(h: Html.H<M>) =>
	h.dl.attrs(sx(styles.properties)).children(
		rows.flatMap(({ key, field, props }) => [
			h.dt.key(`${key}-label`).attrs(sx(styles.label)).children(field),
			h.dd.key(key).attrs(sx(styles.value)).children(
				Suggest(h, { key, props: { agentId: `suggest-worst:${key}`, id: `worst-${key}`, field, ...props } }),
			),
		]),
	)

export const example = { title: "Worst case" }
