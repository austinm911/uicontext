import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { fromMarkdown } from "../../../../src/kit/Blocks.ts"
import { BlocksView } from "../../../../src/kit/EditorBlocks.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"

// A published page, read-only: the same blocks the editor writes, drawn as plain elements with no
// editing. Use it for a shared page, a printout, a message preview or a version in history.

const styles = stylex.create({
	page: {
		inlineSize: "min(100%, 40rem)",
		paddingBlock: space.xl,
		paddingInline: { default: space.xxl, "@media (max-width: 600px)": space.lg },
		borderRadius: corner.card,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
})

let next = 0
const releaseNotes = fromMarkdown(
	[
		"# Release notes 2.4",
		"",
		"Shared pages load **twice as fast**, and comments now stay on the sentence they're about.",
		"",
		"> [!NOTE]",
		"> Workspaces update over the next week. Nothing to do on your side.",
		"",
		"## What's new",
		"",
		"- Comments anchored to a range of text",
		"- Inline databases with saved views",
		"  - Table, board and list layouts",
		"- Faster search across every page",
		"",
		"## Before you upgrade",
		"",
		"- [x] Back up custom templates",
		"- [ ] Tell your team about the new shortcuts",
		"",
		"```ts",
		"const ready = checks.every((check) => check.passed)",
		"```",
	].join("\n"),
	() => `note-${(next += 1)}`,
)

export const ReleaseNotes = <M>(h: Html.H<M>) =>
	BlocksView(h, { blocks: releaseNotes, label: "Release notes 2.4", style: styles.page })

export const example = { title: "A published page" }
