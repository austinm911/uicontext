import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { PageTree } from "../../../../src/kit/PageTree.ts"
import { sx } from "../../../../src/Sx.ts"
import { worstPages } from "../_shared/worst-pages.ts"

// a sidebar's width: a long title, a German compound with nowhere to break, "x", Chinese
const styles = stylex.create({ frame: { inlineSize: 260 } })

export const PageTreeWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		PageTree(h, {
			props: { label: "Pages", pages: worstPages, current: "p2" },
			onEmit: {
				RequestedOpen: () => undefined,
				RequestedRename: () => undefined,
				RequestedCreate: () => undefined,
				RequestedMove: () => undefined,
				RequestedFavorite: () => undefined,
				RequestedDuplicate: () => undefined,
				RequestedDelete: () => undefined,
				RequestedCopyLink: () => undefined,
				RequestedExpand: () => undefined,
			},
		}),
	)

export const example = { title: "Worst case", uses: "domain" }
