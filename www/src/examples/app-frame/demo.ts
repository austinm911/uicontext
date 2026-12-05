import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"
import { AppFrame, PageBar } from "../../../../src/kit/AppFrame.ts"
import { EmptyState } from "../../../../src/kit/States.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ frame: { inlineSize: "100%", blockSize: 420 } })

// a whole small app: the sidebar's links and account, and a page with its header row
export const SmallApp = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		AppFrame(h, {
			app: { name: "Northwind", mark: "N", href: "#" },
			agentId: "app-frame-demo",
			sections: [
				{ items: [{ id: "inbox", label: "Inbox", href: "#inbox", icon: "inbox", count: 4 }, { id: "projects", label: "Projects", href: "#projects", icon: "folder" }] },
				{ label: "Teams", items: [{ id: "design", label: "Design", href: "#design", dot: "#8b5cf6" }, { id: "freight", label: "Freight ops", href: "#freight", dot: "#0ea5e9" }] },
			],
			current: "projects",
			account: { name: "Ada Okafor", meta: "Northwind Freight" },
			main: [
				PageBar(h, { trail: [{ label: "Northwind", href: "#" }, { label: "Projects" }], actions: Button(h, { size: "sm" }).children("New project") }),
				EmptyState(h, { title: "No projects yet", hint: "Projects you create or join show here." }),
			],
		}),
	)

export const example = { title: "A small app", stage: "fill", uses: "states" }
