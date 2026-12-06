import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { TaskTree, type TreeTask } from "../../../../src/TaskTree.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { bot, germanLabel, longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({ frame: { width: "min(100%, 17rem)", padding: space.md, borderRadius: corner.card, backgroundColor: color.raised } })

// forty tasks under one assistant
const many: ReadonlyArray<TreeTask> = Array.from({ length: 40 }, (_, i) => ({
	id: `chase-${i}`, title: `Chase invoice ${4410 + i}`, href: `#chase-${i}`, age: `${i + 1}d`, routine: i % 5 === 0, unread: i < 3,
}))

// a long name and title, a name with nowhere to break, Chinese, Arabic, one letter, an assistant with
// no tasks and no age, and one with forty
export const TaskTreeWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(TaskTree(h, {
		label: "Assistants",
		sections: [
			{ id: "starred", label: "Starred", assistants: [
				{ id: "relay", name: bot.name, persona: { shape: "hexagon", color: "teal" }, state: "working", href: "#relay", age: "now", starred: true, tasks: [
					{ id: "long", title: longTitle, href: "#long", age: "now", unread: true, current: true },
					{ id: "unbroken", title: `${germanLabel}überprüfungsbericht`, href: "#unbroken", age: "11mo", routine: true },
				] },
			] },
			{ id: "all", label: "Your assistants", assistants: [
				{ id: "cjk", name: "王秀英的助手", persona: { shape: "cloud", color: "pink" }, href: "#cjk", age: "2h", tasks: [
					{ id: "cjk-1", title: "整理十二月的发票并发送给财务部门", href: "#cjk-1", age: "2h" },
				] },
				{ id: "rtl", name: "مساعد المبيعات", persona: { shape: "drop", color: "blue" }, state: "waiting", href: "#rtl", age: "3d", tasks: [
					{ id: "rtl-1", title: "إرسال التقرير الأسبوعي إلى الفريق", href: "#rtl-1", age: "3d", unread: true },
				] },
				{ id: "j", name: "J", persona: { shape: "square", color: "gray" }, href: "#j", tasks: [] },
				{ id: "collections", name: "🦊 Collections", persona: { shape: "blob", color: "orange" }, href: "#collections", age: "1d", tasks: many },
			] },
		],
	}))

export const example = { title: "Worst case" }
