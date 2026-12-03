import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type ChangedFileStat, ChangeSummary } from "../../../../src/kit/ChangeSummary.ts"
import { sx } from "../../../../src/Sx.ts"

export const example = {
	title: "Long paths and a huge change",
	description: "Folders lose their middle and the file name stays whole; the numbers never shorten.",
}

const files: ReadonlyArray<ChangedFileStat> = [
	{ path: "packages/design-system/src/components/navigation/sidebar/workspace-switcher/WorkspaceSwitcherMenuItemWithKeyboardShortcut.tsx", additions: 1_284, deletions: 976 },
	{ path: "vendor/generated/protobuf/definitions/billing/v2/invoice_line_item_adjustments_pb.ts", additions: 56_591, deletions: 19_914, status: "added" },
	{ path: "README.md", additions: 1, deletions: 1 },
	...Array.from({ length: 1241 }, (_, i) => ({ path: `vendor/generated/file-${i}.ts`, additions: 12, deletions: 3 })),
]

const styles = stylex.create({ frame: { inlineSize: "min(100%, 26rem)" } })

export const HugeChange = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(ChangeSummary(h, { props: { id: "huge", files, can: ["review"] }, onEmit: { RequestedReview: () => undefined, RequestedOpen: () => undefined } }))
