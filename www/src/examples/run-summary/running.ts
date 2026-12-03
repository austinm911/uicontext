import type { Html } from "@effect/ui/html"
import { RunSummary } from "../../../../src/kit/RunSummary.ts"

export const example = {
	title: "While it works",
	description: "Open on its own, with how long it has worked and what it's on now; receipts slide in as they land.",
	order: 2,
}

export const Running = <M>(h: Html.H<M>) =>
	RunSummary(h, {
		seconds: 42,
		running: true,
		current: "Reading Quillstack's pricing",
		receipts: [
			{ id: "1", kind: "browser", text: "Opened fernway.example/pricing", actions: ["Navigate to URL", "Scroll", "Take screenshot"] },
			{ id: "2", kind: "browser", text: "Opened quillstack.example/pricing", actions: ["Navigate to URL", "Click"] },
		],
	})
