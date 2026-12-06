import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type CheckRun, Checks } from "../../../../src/Checks.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "A long check name and failure, an unbroken URL, other scripts, a run of hours, 1,284 passed, a refused request; then a branch with no checks.",
}

const checks: ReadonlyArray<CheckRun> = [
	{ name: "End-to-end (chromium, shard 12 of 16, accessibility and visual regression)", status: "failed", required: true, duration: 15_942_000, description: longTitle, href: "#e2e" },
	{ name: "Deploy preview", status: "failed", description: longUrl },
	{ name: "ビルド", status: "pending", required: true, description: "ランナーを待っています" },
	{ name: "فحص الأمان", status: "skipped", description: "يعمل على فروع الإصدار فقط" },
	{ name: "🧪", status: "passed", duration: 400 },
	...Array.from({ length: 1_284 }, (_, i): CheckRun => ({ name: `Unit tests (shard ${i + 1})`, status: "passed", duration: 41_000 })),
]

const styles = stylex.create({ frame: { display: "grid", gap: space.xl, inlineSize: "min(100%, 30rem)" } })

export const ChecksWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Checks(h, {
			key: "many",
			props: {
				id: "worst", checks, autoFix: true, autoMerge: false, can: ["rerun", "auto"],
				outcome: { _tag: "Refused", request: "auto-merge", reason: "Auto-merge is off for this repository. An admin can turn it on in Benachrichtigungseinstellungen." },
				label: "Checks on #10284",
			},
		}),
		Checks(h, { key: "none", props: { id: "none", checks: [], can: [] } }),
	)
