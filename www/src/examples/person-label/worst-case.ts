import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PersonLabel, type PersonLabelOptions } from "../../../../src/PersonLabel.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space, stroke } from "../../../../src/tokens.stylex.ts"
import { longEmail } from "../_shared/worst-case.ts"

const styles = stylex.create({
	panel: { display: "grid", gap: space.md, inlineSize: "min(100%, 16rem)", padding: space.lg, borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
})

const rows: ReadonlyArray<PersonLabelOptions & { readonly key: string }> = [
	{ key: "long", person: { id: "christopher", name: "Christopher Alexander Montgomery III", presence: "away" as const }, meta: longEmail, href: "#christopher" },
	{ key: "j", person: { id: "j", name: "J" }, meta: "", size: "sm" as const },
	{ key: "fox", person: { id: "fox", name: "🦊 Fox", presence: "dnd" as const } },
	{ key: "xiuying", person: { id: "xiuying", name: "王秀英" }, meta: "产品设计负责人 · 上海办公室" },
	{ key: "layla", person: { id: "layla", name: "ليلى عبد الله الحربي", presence: "active" as const }, meta: "مديرة نجاح العملاء", size: "lg" as const },
	{ key: "bot", person: { id: "relay", name: "Relay Customer Escalations Assistant", agent: true, image: "/missing/relay.png" }, meta: "Tagged it Billing and Refunds · 1,284 tickets this month" },
]

// a long name and an address with no space to break, one letter and an empty meta line, emoji, Chinese, Arabic, a picture that never loads
export const PersonLabelWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.panel)).children(
		rows.map(({ key, ...options }) => h.div.key(key).children(PersonLabel(h, { key, ...options }))),
	)

export const example = { title: "Worst case" }
