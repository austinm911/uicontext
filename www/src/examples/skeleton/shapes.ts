import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Skeleton, SkeletonGroup } from "../../../../src/Skeleton.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(12rem, 1fr))", gap: space.xl, inlineSize: "min(100%, 40rem)" },
	card: {
		display: "grid",
		gap: space.md,
		padding: space.lg,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	cover: { aspectRatio: "16 / 9", blockSize: "auto" },
	byline: { display: "flex", alignItems: "center", gap: space.sm },
	face: { inlineSize: 20, blockSize: 20 },
	name: { inlineSize: "40%" },
	title: { inlineSize: "80%" },
})

// a gallery of docs: the cover keeps its aspect ratio, the title is a heading's line, the byline a small one
export const DocCards = <M>(h: Html.H<M>) =>
	SkeletonGroup(h, { label: "Loading documents", delay: false, style: styles.grid }).children(
		["a", "b", "c"].map((key) =>
			h.div.key(key).attrs(sx(styles.card)).children(
				Skeleton(h, { style: styles.cover }),
				Skeleton(h, { text: "lg", style: styles.title }),
				Skeleton(h, { text: "sm", lines: 2 }),
				h.div.attrs(sx(styles.byline)).children(Skeleton(h, { shape: "circle", style: styles.face }), Skeleton(h, { text: "xs", style: styles.name })),
			)),
	)

export const example = {
	title: "Shapes",
	description: "A block keeps the cover's aspect ratio, each text line takes its font size, and a circle stands in for a face.",
	order: 1,
}
