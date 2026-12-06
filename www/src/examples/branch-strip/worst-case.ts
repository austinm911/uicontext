import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { BranchStrip } from "../../../../src/BranchStrip.ts"
import { type CheckRun, Checks } from "../../../../src/Checks.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "Long branch names with a huge change, conflicts in 1,284 files, a branch 10,000 commits behind, other scripts, and a one-letter branch with no change at all.",
}

const checks: ReadonlyArray<CheckRun> = [
	{ name: "End-to-end (chromium, shard 12 of 16, accessibility and visual regression)", status: "failed", required: true, description: longTitle },
	...Array.from({ length: 99 }, (_, i): CheckRun => ({ name: `Unit tests (shard ${i + 1})`, status: "passed", required: true })),
]

const Message = UiSchema.TaggedEnum({ ToggledChecks: { open: Schema.Boolean }, Pressed: {} })

const styles = stylex.create({ frame: { display: "grid", gap: space.md, inlineSize: "min(100%, 40rem)" } })

export const BranchStripWorstCase = Html.component({
	name: "BranchStripWorstCase",
	model: Schema.Struct({ checksOpen: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ checksOpen: false }),
	update: {
		ToggledChecks: ($, { open }) => $.evolve({ checksOpen: open }),
		Pressed: ($) => $.model,
	},
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(
		BranchStrip(h, {
			id: "long", base: "release/2026-q4-enterprise-billing-migration",
			head: "aleksandra.wisniewska-kowalczyk/fix-invoice-pdf-cuts-off-long-company-names-with-registration-numbers",
			additions: 56_591, deletions: 19_914,
			sync: { state: "conflicts", files: 1_284 },
			syncAction: { label: "Resolve", pressed: Message.Pressed() },
			pullRequest: { number: 102_843, state: "draft" },
			checks,
			checksOpen: model.checksOpen,
			toggledChecks: (open) => Message.ToggledChecks({ open }),
			checksPanel: [Checks(h, { key: "long-checks", props: { id: "102843", checks, can: [], label: "Checks on #102843" } })],
			actions: [Button(h, { size: "sm" }).on("click", Message.Pressed()).children("View PR")],
		}),
		BranchStrip(h, {
			id: "behind", base: "main", head: "wang/日程表-更新", additions: 1, deletions: 0,
			sync: { state: "behind", commits: 10_000 },
			syncAction: { label: "Update branch", pressed: Message.Pressed() },
		}),
		BranchStrip(h, { id: "rtl", base: "main", head: "نور/إصلاح-الفواتير", additions: 0, deletions: 1_284, pullRequest: { number: 1, state: "merged" } }),
		BranchStrip(h, { id: "tiny", base: "main", head: "j", additions: 0, deletions: 0, sync: { state: "behind", commits: 1 }, pullRequest: { number: 7, state: "closed" } }),
	),
})
