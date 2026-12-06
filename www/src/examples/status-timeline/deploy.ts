import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { StatusTimeline } from "../../../../src/StatusTimeline.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, typography } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	wrap: { inlineSize: "min(100%, 28rem)" },
	code: { fontFamily: typography.codeFamily, fontSize: font.xs, color: color.danger },
})

// a deploy that failed at its health check, with how long each step took
export const FailedDeploy = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		StatusTimeline(h, {
			label: "Deploy 8f3c2a1 to production",
			density: "compact",
			steps: [
				{ title: "Build", state: "done", time: "14:02", meta: "1m 48s" },
				{ title: "Tests", state: "done", time: "14:04", meta: "3m 12s" },
				{ title: "Migrate database", state: "done", time: "14:07", meta: "22s" },
				{ title: "Health check", state: "failed", time: "14:08", meta: "30s", description: h.span.attrs(sx(styles.code)).children("GET /healthz returned 503 three times") },
				{ title: "Switch traffic", state: "upcoming" },
			],
		}),
	)

export const example = {
	title: "A deploy that failed",
	description: "`meta` sits beside the time; `density: \"compact\"` tightens the steps for a side panel.",
	order: 1,
}
