import type { Html } from "effect/ui/html"
import { Treemap } from "../../../../src/charts/Treemap.ts"

const gb = { style: "unit", unit: "gigabyte" } as const

// what fills a laptop's disk, one color per folder
export const DiskUsage = <M>(h: Html.H<M>) =>
	Treemap(h, {
		label: "Disk usage",
		height: 260,
		format: gb,
		items: [
			{ id: "photos", label: "Photos", value: 142 },
			{ id: "xcode", label: "Developer", value: 88 },
			{ id: "mail", label: "Mail", value: 21 },
			{ id: "music", label: "Music", value: 36 },
			{ id: "movies", label: "Movies", value: 64 },
			{ id: "downloads", label: "Downloads", value: 17 },
			{ id: "documents", label: "Documents", value: 9 },
			{ id: "system", label: "System", value: 28 },
		],
	})

export const example = {
	title: "Without groups",
	description: "Each part takes the next chart color. Tiles too small for a name still say it on hover and to a screen reader.",
	order: 1,
}
