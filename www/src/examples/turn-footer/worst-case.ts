import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { TurnFooter } from "../../../../src/TurnFooter.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { worstNow } from "../_shared/worst-case.ts"

export const example = {
	title: "Worst case",
	description: "Hours of work, millions of tokens and a big bill, long and non-Latin file names among 1,284 files; a turn that failed at once; one just started.",
}

const files = [
	{ path: "packages/design-system/src/components/navigation/WorkspaceSwitcherMenuItemWithKeyboardShortcut.tsx", additions: 56_591, deletions: 19_914 },
	{ path: "docs/ja/はじめに/インストールガイド.md", additions: 1, deletions: 0 },
	{ path: "src/i18n/الإعدادات.json", additions: 0, deletions: 1 },
	...Array.from({ length: 1_281 }, (_, i) => ({ path: `vendor/generated/file-${i}.ts`, additions: 12, deletions: 3 })),
]

const styles = stylex.create({ frame: { display: "grid", gap: space.lg, inlineSize: "min(100%, 36rem)" } })

export const TurnFooterWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		TurnFooter(h, {
			key: "long",
			elapsed: 15_942_000,
			at: worstNow,
			timeZone: "UTC",
			model: "Quill 4 Extended Reasoning (1M context, preview)",
			tokens: 12_480_000,
			cost: 18_432.07,
			files,
			limit: 3,
			copy: "Done.",
		}),
		TurnFooter(h, { key: "failed", elapsed: 400, state: "failed", at: worstNow, timeZone: "UTC" }),
		TurnFooter(h, { key: "running", elapsed: 0, state: "running", tokens: 1, cost: 0 }),
	)
