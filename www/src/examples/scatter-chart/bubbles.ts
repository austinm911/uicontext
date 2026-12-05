import type { Html } from "effect/ui/html"
import { ScatterChart } from "../../../../src/charts/Scatter.ts"

// a site's pages by load time and bounce rate, each dot sized by its visits
const pages: ReadonlyArray<readonly [string, number, number, number]> = [
	["/", 1.1, 0.32, 48_200], ["/pricing", 1.6, 0.41, 21_400], ["/docs", 0.9, 0.22, 33_900], ["/blog", 2.8, 0.63, 12_100],
	["/signup", 1.3, 0.28, 9_800], ["/changelog", 2.1, 0.47, 4_300], ["/customers", 3.4, 0.71, 3_100], ["/careers", 2.5, 0.58, 2_200],
	["/integrations", 1.9, 0.36, 7_600], ["/security", 1.4, 0.31, 2_900], ["/status", 0.7, 0.18, 6_400], ["/contact", 1.2, 0.44, 3_700],
]

export const PageSpeed = <M>(h: Html.H<M>) =>
	ScatterChart(h, {
		props: {
			label: "Pages by load time and bounce rate",
			height: 320,
			x: { label: "Load time", format: { style: "unit", unit: "second" }, zero: true },
			y: { label: "Bounce rate", format: { style: "percent", digits: 0 } },
			size: { label: "Visits" },
			series: [{ id: "pages", label: "Pages", color: 7, points: pages.map(([path, x, y, size]) => ({ id: path, label: path, x, y, size })) }],
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, RequestedRetry: () => undefined },
	})

export const example = {
	title: "Sized by a third measure",
	description: "`size` draws each dot's area from a third value, here visits; the tooltip and table name it.",
	order: 1,
}
