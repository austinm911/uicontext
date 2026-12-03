import type { DeliverableContent } from "../../../../src/kit/Deliverable.ts"

// Sample files for the deliverable examples: a short account deck whose last slide the agent added,
// a two-page memo, and a vendor comparison with two sheets.

export const deck: DeliverableContent = { _tag: "Slides", slides: [
	{ cover: true, eyebrow: "Account plan · Q1 2027", title: "Halden Health", subtitle: "Strategic account plan for the Dec 9 review" },
	{ eyebrow: "Executive summary", title: "Halden is ready to grow past the pilot",
		stats: [{ value: "$2.4M", label: "Current ARR" }, { value: "94%", label: "Weekly active seats" }, { value: "+42%", label: "Workflows since January" }],
		bullets: ["Two executive sponsors", "Forecasting is the next team to onboard", "CISO review due Jan 15"] },
	{ eyebrow: "Adoption", title: "Usage keeps climbing", chart: { label: "Workflows per month (thousands)", bars: [
		{ label: "Aug", value: 7.4, display: "7.4k" }, { label: "Sep", value: 8, display: "8.0k" }, { label: "Oct", value: 8.9, display: "8.9k" }, { label: "Nov", value: 9.1, display: "9.1k", highlight: true },
	] } },
	{ eyebrow: "Forecast", title: "$1.2M upside if governance clears by Jan 15",
		chart: { label: "Forecast ARR ($M)", bars: [
			{ label: "Today", value: 2.4, display: "$2.4M" }, { label: "FY27 base", value: 2.9, display: "$2.9M" }, { label: "With expansion", value: 3.6, display: "$3.6M", highlight: true },
		] },
		notes: [
			{ label: "Risks", text: "CISO needs audit-log and data-boundary evidence" },
			{ label: "Next steps", text: "Dec 9 review → Jan 15 sign-off → Feb 1 pilot" },
		],
		source: "Source: data room and #acct-halden" },
] }

export const memo: DeliverableContent = { _tag: "Document", pages: [
	{ blocks: [
		{ _tag: "Heading", level: 1, text: "Q4 board update" },
		{ _tag: "Paragraph", text: "We closed the quarter ahead of plan: revenue grew 18% to $4.12M and retention stayed above 120%." },
		{ _tag: "Callout", text: "Decision needed: approve the FY27 hiring plan." },
		{ _tag: "Bullets", items: ["Net retention 121%", "Two enterprise logos", "Forecasting is generally available"] },
	] },
	{ blocks: [
		{ _tag: "Heading", level: 2, text: "Financials" },
		{ _tag: "Table", table: { columns: ["", "Q3", "Q4"], rows: [["Revenue", "$3.49M", "$4.12M"], ["Burn", "$455k", "$410k"], ["Runway", "22 mo", "26 mo"]] } },
	] },
] }

export const comparison: DeliverableContent = { _tag: "Sheet", sheets: [
	{ name: "Comparison", columns: [
		{ label: "Vendor", width: 12 }, { label: "Per seat / mo", align: "end", width: 13 }, { label: "40 seats / yr", align: "end", width: 13 }, { label: "SSO", width: 6 }, { label: "Fit", width: 30 },
	], rows: [
		["Fernway", "$14", "$6,720", "Yes", "Best fit, under budget"],
		["Orbitly", "$25", "$12,000", "Yes", "Over budget"],
		["Quillstack", "$18", "$8,640", "Yes", "No audit log below Enterprise"],
	], marks: [{ row: 0, tone: "success" }] },
	{ name: "Sources", columns: [{ label: "Vendor", width: 12 }, { label: "Page", width: 30 }], rows: [["Fernway", "fernway.example/pricing"], ["Orbitly", "orbitly.example/pricing"]] },
] }
