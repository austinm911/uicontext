import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type FlowStep, FlowDiagram } from "../../../../src/FlowDiagram.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longTitle, longUrl } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "Long titles and app names, an unbroken URL, Japanese and Arabic, a failure with a long reason, six paths with nested ones, 40 steps in a row; then a workflow with no steps.",
	stage: "fill",
}

const many: ReadonlyArray<FlowStep> = Array.from({ length: 40 }, (_, i): FlowStep =>
	({ id: `row-${i}`, kind: "action", number: String(i + 5), title: `Add row ${i + 1}`, app: "Sheets", status: "ready" }))

const steps: ReadonlyArray<FlowStep> = [
	{ id: "trigger", kind: "trigger", number: "1", title: longTitle, app: "Northwind Industries Holdings customer escalations", status: "ready", badge: { tone: "info", label: "Edited by the assistant" } },
	{ id: "fetch", kind: "action", number: "2", title: `GET ${longUrl}`, app: "Webhooks", status: "failed", statusText: `${longTitle}, so the request timed out after 30 seconds and was retried 1,284 times` },
	{
		id: "split", kind: "paths", number: "3", title: "Split by region", app: "Paths", status: "ready",
		paths: [
			{ id: "ja", label: "日本", condition: "地域が日本の場合", status: "ready", steps: [{ id: "ja-1", kind: "action", number: "3A.1", title: "請求書を送る", app: "メール", status: "ready" }] },
			{ id: "ar", label: "الشرق الأوسط", condition: "إذا كانت المنطقة الشرق الأوسط", status: "attention", steps: [{ id: "ar-1", kind: "action", number: "3B.1", title: "أرسل الفاتورة", app: "البريد", status: "attention", statusText: "اختر حسابًا" }] },
			{
				id: "eu", label: "Europe (Benachrichtigungseinstellungen apply)", condition: longTitle, status: "error",
				steps: [{
					id: "eu-split", kind: "paths", number: "3C.1", title: "Split by country", app: "Paths",
					paths: [
						{ id: "de", label: "Deutschland", steps: [{ id: "de-1", kind: "ai", number: "3C.1A.1", title: "Rechnungsübersicht zusammenfassen", app: "AI", status: "running" }] },
						{ id: "fr", label: "France", steps: [] },
					],
				}],
			},
			{ id: "us", label: "US", steps: [{ id: "us-1", kind: "approval", number: "3D.1", title: "Ask a person", app: "Approvals", status: "waiting" }] },
			{ id: "x", label: "X", steps: [] },
			{ id: "rest", label: "Everyone else", condition: "When no other path matches", steps: [{ id: "rest-1", kind: "delay", number: "3F.1", title: "Wait 10,000 days", app: "Delay", disabled: true }] },
		],
	},
	{ id: "emoji", kind: "code", number: "4", title: "🧮", app: "Code" },
	...many,
]

const styles = stylex.create({ frame: { display: "grid", gap: space.xl, inlineSize: "100%", minInlineSize: 0 } })

export const FlowDiagramWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		FlowDiagram(h, {
			key: "long",
			props: { id: "worst", agentId: "canvas:worst", label: longTitle, steps, selected: "fetch", can: ["add", "move", "remove", "duplicate", "disable"] },
		}),
		FlowDiagram(h, { key: "empty", props: { id: "empty", agentId: "canvas:empty", label: "Untitled", steps: [], can: ["add"] } }),
	)
