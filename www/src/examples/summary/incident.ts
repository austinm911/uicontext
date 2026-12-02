import type { Citation } from "../../../../src/kit/Cite.ts"

// An incident thread: EU card payments fail after Tuesday's deploy, and a fix is in review.

export const sources: ReadonlyArray<Citation> = [
	{
		id: "s1",
		label: "1",
		title: "Mira's comment",
		source: "PAY-412",
		kind: "comment",
		href: "#PAY-412-c3",
		snippet: "Every failure is a card issued in the EU, at the 3-D Secure step.",
	},
	{
		id: "s2",
		label: "2",
		title: "Deploy log, 14:02",
		source: "#deploys",
		kind: "message",
		href: "#deploys-1402",
		snippet: "checkout-web 2026.11.24 rolled out to 100%.",
	},
	{
		id: "s3",
		label: "3",
		title: "Ben's pull request",
		source: "checkout-web#881",
		kind: "page",
		href: "#pr-881",
		snippet: "Keep the session cookie across the 3-D Secure redirect.",
	},
]

export const summary =
	"Card payments fail for customers in the EU since Tuesday's deploy [1][2]. The new 3-D Secure redirect drops the session cookie, so the bank's answer never reaches checkout. Ben has a fix in review and wants a second reviewer before it ships [3]."
