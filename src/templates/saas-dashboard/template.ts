import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "saas-dashboard",
	order: 5,
	title: "SaaS dashboard",
	description: "Run a SaaS business from one frame: revenue and accounts at a glance, every customer a click away in the side panel or a tab of their own, billing, and a status bar that says when it last synced.",
	dir: "saas-dashboard",
	entry: "DashboardTemplate",
	screens: [
		{ path: "/", title: "Overview", description: "Revenue, accounts, churn and retention with their trend, revenue by day, three accounts worth a look, failed payments to retry, and the largest accounts." },
		{ path: "/customers", title: "Customers", description: "Every account in a grid: search, sort and filter; one opens in the side panel or in a tab." },
		{ path: "/customers/:id", title: "Customer", description: "One account in full: plan, seats, health, activity and notes." },
		{ path: "/billing", title: "Billing", description: "The plan, usage, card on file and invoices." },
		{ path: "/search", title: "Search", description: "Accounts and pages by name." },
		{ path: "/notifications", title: "Notifications", description: "What happened across accounts, newest first, to read or mark read." },
		{ path: "/settings", title: "Settings", description: "Profile, notifications and team." },
	],
	backend: { file: "services/Dashboard.ts", service: "Dashboard", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Dashboard.sample in services/Dashboard.ts", "The docs page, if your help lives elsewhere: pages/docs and the Docs route and rail place"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
