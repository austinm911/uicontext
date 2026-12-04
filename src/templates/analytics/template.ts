import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "analytics",
	order: 70,
	title: "Analytics dashboard",
	description: "See how a product is doing and why: key numbers against the period before, charts you can click into, funnels, retention, users and events, all narrowed to one segment.",
	dir: "analytics",
	entry: "AnalyticsTemplate",
	screens: [
		{ path: "/", title: "Overview", description: "Five numbers with their change and trend, revenue and active users by day, top pages and sources. Click a day or a source to narrow every report." },
		{ path: "/funnels", title: "Funnels", description: "Signup to paid, step by step, and weekly retention cohorts." },
		{ path: "/users", title: "Users", description: "Everyone in the segment, searched, sorted and paged; one opens in a drawer with its own link." },
		{ path: "/events", title: "Events", description: "Every event with its trend; one by day, by dimension and its latest occurrences." },
		{ path: "/settings", title: "Settings", description: "Team, API keys and billing." },
	],
	backend: { file: "services/Analytics.ts", service: "Analytics", sample: "services/generate.ts" },
	remove: ["services/generate.ts, and Analytics.sample in services/Analytics.ts"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
