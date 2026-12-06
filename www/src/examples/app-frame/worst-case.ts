import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AppFrame, PageBar } from "../../../../src/AppFrame.ts"
import { Button } from "../../../../src/Button.ts"
import { EmptyState } from "../../../../src/States.ts"
import { sx } from "../../../../src/Sx.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-data.ts"

const styles = stylex.create({ frame: { inlineSize: "100%", blockSize: 420 } })

// A long app name, links with long and unbroken labels, Arabic and Chinese, counts of 1 and 1,284,
// thirty teams to scroll past, a long account, and a trail five levels deep ending in a long title.
export const AppFrameWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		AppFrame(h, {
			app: { name: "Northwind Industries Holdings International", mark: "N", href: "#" },
			agentId: "app-frame-worst-case",
			sections: [
				{
					items: [
						{ id: "inbox", label: "Inbox", href: "#inbox", icon: "inbox", count: 1284 },
						{ id: "projects", label: "Projects and programs across every region", href: "#projects", icon: "folder", count: 1 },
						{ id: "settings", label: germanLabel, href: "#settings", icon: "folder" },
					],
				},
				{
					label: "Teams you belong to, including archived ones",
					items: [
						{ id: "ar", label: "فريق العمليات والخدمات اللوجستية", href: "#ar", dot: "#8b5cf6" },
						{ id: "zh", label: "设计团队", href: "#zh", dot: "#0ea5e9", count: 0 },
						{ id: "x", label: "X", href: "#x", dot: "#f59e0b" },
						...Array.from({ length: 30 }, (_, i) => ({ id: `team-${i}`, label: `Regional freight team ${i + 1}`, href: `#team-${i}`, dot: "#10b981" })),
					],
				},
			],
			current: "projects",
			account: { name: "Christopher Alexander Montgomery III", meta: longEmail },
			main: [
				PageBar(h, {
					trail: [
						{ label: "Northwind Industries Holdings International", href: "#" },
						{ label: "Projects and programs across every region", href: "#projects" },
						{ label: "Q3", href: "#q3" },
						{ label: "فريق العمليات", href: "#ar" },
						{ label: longTitle },
					],
					actions: Button(h, { size: "sm" }).children("New project"),
				}),
				EmptyState(h, { title: "No projects match", hint: "Nothing in 1,284 projects matches the filters. Clear one to see more." }),
			],
		}),
	)

export const example = { title: "Worst case", uses: "empty-state", stage: "fill" }
