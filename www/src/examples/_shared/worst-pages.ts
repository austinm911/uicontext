import type { TreePage } from "../../../../src/kit/PageTree.ts"
import { longTitle, germanLabel } from "./worst-case.ts"

// Pages with the worst realistic titles, for the page tree.

export const worstPages: ReadonlyArray<TreePage> = [
	{ id: "p1", title: longTitle, icon: "🧾" },
	{ id: "p2", title: germanLabel, parent: "p1" },
	{ id: "p3", title: "x" },
	{ id: "p4", title: "王秀英的会议记录" },
]
