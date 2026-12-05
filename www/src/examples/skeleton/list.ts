import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { SkeletonList } from "../../../../src/Skeleton.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ panel: { display: "grid", gap: space.xxl, inlineSize: "min(100%, 26rem)" } })

// for a side panel or a settings section, where drawing the real layout isn't worth it
export const PanelPlaceholders = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.panel)).children(
		SkeletonList(h, { label: "Loading members", shape: "rows", count: 4 }),
		SkeletonList(h, { label: "Loading the summary", count: 3 }),
	)

export const example = { title: "A ready-made list", description: "`SkeletonList` draws lines, rows or one block, for a panel whose layout isn't worth drawing.", order: 2 }
