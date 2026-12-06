import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Composer } from "../../../../src/Composer.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { bot, germanLabel, longUrl, worstActors } from "../_shared/worst-case.ts"

const styles = stylex.create({
	rows: { display: "grid", gap: space.xl, inlineSize: "min(100%, 36rem)" },
	row: { display: "grid", gap: space.sm },
	label: { color: color.muted, fontSize: font.sm },
})

// a draft with a link and a word that never breaks, Arabic, a long reason it can't send, long modes
const cases = [
	{
		key: "draft",
		label: "Long draft",
		props: {
			agentId: "composer:worst-draft",
			label: "Message #customer-escalations-emea-enterprise",
			initialDraft: `Please check ${longUrl} and Rechtsschutzversicherungsgesellschaften before 5pm 🙏🏽🎉`,
			mentionables: worstActors,
			attachments: true,
			modes: [
				{ id: "agent", label: "Agent with full repository access" },
				{ id: "settings", label: germanLabel },
			],
		},
	},
	{
		key: "rtl",
		label: "Right to left",
		props: { agentId: "composer:worst-rtl", label: "رسالة إلى الفريق", initialDraft: "هل يمكنك مراجعة الفاتورة رقم ١٢٨٤ قبل الاجتماع؟" },
	},
	{
		key: "blocked",
		label: "Can’t send",
		props: {
			agentId: "composer:worst-blocked",
			label: `Message ${bot.name}`,
			disabledReason:
				"You’ve used all 10,000 agent messages in the Northwind Enterprise plan this billing period. They reset on 1 January 2027; an admin can raise the limit.",
		},
	},
	{
		key: "running",
		label: "Agent running",
		props: { agentId: "composer:worst-running", label: "Message 王秀英", placeholder: "写点什么…", running: true },
	},
]

export const ComposerWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.rows)).children(
		cases.map(({ key, label, props }) =>
			h.div.key(key).attrs(sx(styles.row)).children(
				h.span.attrs(sx(styles.label)).children(label),
				Composer(h, { key, props }),
			)),
	)

export const example = { title: "Worst case" }
