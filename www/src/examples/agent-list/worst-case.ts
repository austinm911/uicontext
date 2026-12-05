import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AgentList, AgentRow } from "../../../../src/AgentList.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Hard data",
	description: "A long name and role, an unbroken address, emoji, other scripts, a big count and no status at all, in a 280px column.",
	order: 3,
}

const styles = stylex.create({ column: { width: "min(100%, 280px)", padding: space.sm, borderRadius: corner.card, backgroundColor: color.raised } })

export const HardData = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(AgentList(h, {
		label: "Agents",
		children: [
			AgentRow(h, { key: "long", href: "#long", name: "Aleksandra Wiśniewska-Kowalczyk's Procurement Agent", role: "Benachrichtigungseinstellungen",
				persona: { shape: "hexagon", color: "teal" }, stamp: "Yesterday", unread: true, starred: true,
				preview: "Sent 1,284 reminders to bartholomew.fitzgerald@northwind-industries-holdings.example.com and 12 others; 3 bounced and need a new address." }),
			AgentRow(h, { key: "emoji", href: "#emoji", name: "🦊 Fox", persona: { shape: "blob", color: "orange" }, stamp: "11:02 PM", preview: "👩🏽‍💻 Priya's PR is merged. 🎉" }),
			AgentRow(h, { key: "cjk", href: "#cjk", name: "王秀英", persona: { shape: "cloud", color: "pink" }, stamp: "Nov 12", preview: "日程を更新しました。木曜日の会議は午後三時からです。" }),
			AgentRow(h, { key: "rtl", href: "#rtl", name: "نور الهدى", persona: { shape: "drop", color: "blue" }, stamp: "Monday", preview: "تم إرسال التقرير الأسبوعي." }),
			AgentRow(h, { key: "j", href: "#j", name: "J", persona: { shape: "square", color: "gray" } }),
		],
	}))
