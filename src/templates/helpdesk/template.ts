import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "helpdesk",
	order: 85,
	title: "Helpdesk",
	description: "Answer customers from one queue: every ticket against its SLA, replies and internal notes, macros and a drafted reply from the knowledge base, and reports on how fast and how well.",
	dir: "helpdesk",
	entry: "HelpdeskTemplate",
	screens: [
		{ path: "/", title: "Queue", description: "Views with counts, nearest SLA first, red once breached. j/k to move, a to assign, s for the status, e to solve, with Undo; select many to assign, tag or solve." },
		{ path: "/tickets/:id", title: "Ticket", description: "The conversation with notes set apart, the reply box with macros, article links and the status it sets, the drafted reply with its sources, merge, who else is on it, and the rating once solved." },
		{ path: "/customers/:id", title: "Customer", description: "Who they are and where, their plan and what they’ve paid, and every ticket they’ve opened." },
		{ path: "/orgs/:id", title: "Organization", description: "The account from support’s side: plan, seats, people and tickets." },
		{ path: "/articles/:id", title: "Article", description: "Markdown beside its preview, saved as you pause, published to the help center replies link to." },
		{ path: "/reports", title: "Reports", description: "First reply and resolution times, satisfaction, tickets by channel and the backlog, over any period." },
		{ path: "/settings", title: "Settings", description: "SLA targets by priority, macros, the team and the channels." },
	],
	backend: { file: "services/Helpdesk.ts", service: "Helpdesk", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Helpdesk.sample in services/Helpdesk.ts", "The drafted replies, if you have no model to write them: `answers` in services/Helpdesk.ts and the Suggest card in pages/ticket/TicketPage.ts"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
