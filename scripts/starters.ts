// The app templates: each is a complete app under `src/templates/<dir>/`, installed as one registry
// item with the shared template files. The catalog page shows these screens, where the backend
// plugs in, and what to delete.

export interface TemplateScreen {
	/** the route's path, as the app prints it */
	readonly path: string
	readonly title: string
	readonly description: string
}

export interface TemplateEntry {
	readonly title: string
	readonly description: string
	/** the folder under src/templates */
	readonly dir: string
	/** the root component that brings its own in-memory Router */
	readonly entry: string
	readonly screens: ReadonlyArray<TemplateScreen>
	/** the service interface every query and Command goes through, relative to the template's folder */
	readonly backend: { readonly file: string; readonly service: string; readonly sample: string }
	/** what to delete once your own data flows */
	readonly remove: ReadonlyArray<string>
}

const entries = {
	"ai-chat": {
		title: "AI chat",
		description: "An assistant people talk to all day: chats in a searchable sidebar, answers that stream, other versions to compare, files, voice, and a link to share.",
		dir: "ai-chat",
		entry: "AiChat",
		screens: [
			{ path: "/", title: "New chat", description: "A greeting, prompts to start from, the model picker and the composer." },
			{ path: "/c/:id", title: "Chat", description: "The conversation: streamed answers with Stop, Retry with any model, versions, edits that branch, ratings, read aloud and share." },
		],
		backend: { file: "services/Chats.ts", service: "Chats", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Chats.sample in services/Chats.ts, which writes the sample answers", "The voice button, if you have no speech-to-text: VoiceInput in pages/chats/ChatPage.ts"],
	},
	"issue-tracker": {
		title: "Issue tracker",
		description: "Triage issues with the keyboard in saved views, move work across a board, and discuss any issue on its own page.",
		dir: "issue-tracker",
		entry: "IssueTracker",
		screens: [
			{ path: "/", title: "Issues", description: "The first saved view, grouped by status. j/k to move, c to create, ⌘K to jump." },
			{ path: "/views/:view", title: "Saved view", description: "Any saved view as a list or a board, with its filter, sort, grouping and fields." },
			{ path: "/issues/:id", title: "Issue", description: "One issue: fields edited in place, a description that saves as you type, history and comments." },
		],
		backend: { file: "services/Issues.ts", service: "Issues", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Issues.sample in services/Issues.ts", "The saved views you don’t want in services/seed.ts", "Board support: drop \"board\" from the layouts in pages/IssuesPage.ts"],
	},
	"doc-workspace": {
		title: "Doc workspace",
		description: "Write pages in a nested tree, move blocks by their handles, keep a database inside a page, and discuss the text in comments.",
		dir: "doc-workspace",
		entry: "DocWorkspace",
		screens: [
			{ path: "/", title: "Start page", description: "The workspace’s start page, the first thing people open." },
			{ path: "/pages/:id", title: "Page", description: "Blocks with handles and `/`, an inline database, comments on a phrase, sharing, and the pages that link here." },
			{ path: "/trash", title: "Trash", description: "Trashed pages with their subpages, to restore or delete for good." },
			{ path: "/today", title: "Today", description: "Today’s note, made the first time you open it." },
		],
		backend: { file: "services/Docs.ts", service: "Docs", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Docs.sample in services/Docs.ts", "The trash, if pages delete at once: pages/trash/TrashPage.ts and the Trash route"],
	},
	"automation-builder": {
		title: "Workflow builder",
		description: "Build trigger-to-action workflows on a canvas, map fields with sample data, test a run, replay history, and let an assistant propose changes.",
		dir: "automation-builder",
		entry: "AutomationBuilder",
		screens: [
			{ path: "/", title: "Workflows", description: "Every workflow with its status and last run, and a button to start a new one." },
			{ path: "/workflows/:id", title: "Editor", description: "The canvas with its trigger and steps, step setup with field mapping, and the docked assistant." },
			{ path: "/workflows/:id/runs", title: "Run history", description: "Every run of the workflow, newest first." },
			{ path: "/workflows/:id/runs/:run", title: "Run", description: "One run’s steps with their input and output, to replay or delete." },
		],
		backend: { file: "services/Workflows.ts", service: "Workflows", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Workflows.sample in services/Workflows.ts", "The assistant, if your app has none: its panel in pages/workflows/WorkflowPage.ts"],
	},
	"tables": {
		title: "Database",
		description: "Linked tables in a typed grid with every field kind, saved views as a table, board, list, calendar or form, and records on their own pages.",
		dir: "tables",
		entry: "Tables",
		screens: [
			{ path: "/", title: "Home", description: "The first table on its first saved view." },
			{ path: "/tables/:table", title: "Table", description: "A typed grid over one table, with the field editor and the docked assistant." },
			{ path: "/tables/:table/views/:view", title: "Saved view", description: "Any saved view: a table, board, list, calendar or intake form." },
			{ path: "/tables/:table/records/:id", title: "Record", description: "One record editable in place, with its linked records as links." },
		],
		backend: { file: "services/Base.ts", service: "Base", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Base.sample in services/Base.ts", "The assistant, if your app has none: the panel in App.ts and its queries"],
	},
	crm: {
		title: "CRM",
		description: "Work a sales pipeline: deals by stage with totals and a weighted forecast, companies and people tied together, every touch on a timeline, and reports.",
		dir: "crm",
		entry: "CrmTemplate",
		screens: [
			{ path: "/", title: "Pipeline", description: "Open deals by stage with each stage’s total, the weighted forecast, drag to move, Undo, and quick add." },
			{ path: "/deals", title: "Deals", description: "Every deal in a grid, on saved views, narrowed by filters and a close-date range, exported as CSV." },
			{ path: "/deals/:id", title: "Deal", description: "The stage path, fields edited in place, the next step, people, tasks, and the timeline of emails, calls, meetings and notes." },
			{ path: "/companies/:id", title: "Company", description: "What enrichment found, its deals and people, and its history." },
			{ path: "/people/:id", title: "Person", description: "Their company, the deals they’re on, their tasks and every touch." },
			{ path: "/inbox", title: "Inbox", description: "Logged emails beside the one being read, linked to the person, company and deal." },
			{ path: "/tasks", title: "Tasks", description: "Overdue, today and the week ahead, ticked off in place." },
			{ path: "/reports", title: "Reports", description: "Won and lost by month, pipeline by stage, win rate and days to win, by period." },
			{ path: "/import", title: "Import", description: "Contacts from a CSV: match columns, review the rows that can’t come in, import the rest." },
		],
		backend: { file: "services/Crm.ts", service: "Crm", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Crm.sample in services/Crm.ts", "The sample CSV in pages/import/ImportPage.ts"],
	},
	analytics: {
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
	},
	storefront: {
		title: "Storefront",
		description: "A shop and its admin: browse, filter and buy with a bag that answers at once, a checkout that ships anywhere, and the orders, products and discounts behind it.",
		dir: "storefront",
		entry: "StorefrontTemplate",
		screens: [
			{ path: "/", title: "Home", description: "The hero, the collections and the best sellers, each with quick view." },
			{ path: "/collections/:id", title: "Collection", description: "A grid narrowed by price, size, color and stock, sorted, with Load more; every filter is in the URL." },
			{ path: "/products/:handle", title: "Product", description: "A gallery that swipes and zooms, color and size with what’s sold out, delivery dates, reviews and related products." },
			{ path: "/cart", title: "Bag", description: "Edit quantities, remove with Undo, apply a code and estimate shipping. The bag also slides over every page." },
			{ path: "/checkout", title: "Checkout", description: "Contact, an address that follows the country, delivery, and a slot for your payment provider; then review and place." },
			{ path: "/account", title: "Account", description: "Orders with tracking, addresses and returns." },
			{ path: "/admin", title: "Admin home", description: "Sales, orders and conversion over 30 days, what to fulfill and what’s running low." },
			{ path: "/admin/orders/:id", title: "Order", description: "Items, fulfill with tracking, refund by item, cancel, notes and the timeline." },
			{ path: "/admin/products/:id", title: "Product editor", description: "Pictures, sizes and colors with a variant grid for price and stock, and search listing." },
			{ path: "/admin/discounts", title: "Discounts", description: "Codes by percent, amount or free shipping, with limits and end dates." },
		],
		backend: { file: "services/Store.ts", service: "Store", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Store.sample in services/Store.ts", "components/ProductArt.ts once your products have photos: ProductImage shows them"],
	},
	"coding-agent-workspace": {
		title: "Coding agent",
		description: "Run coding sessions with a plan, an editor, a terminal and a browser, approve what the agent asks, and review its pull request.",
		dir: "coding-agent",
		entry: "CodingAgent",
		screens: [
			{ path: "/", title: "Sessions", description: "Every session, grouped by what needs you, what’s working and what’s done." },
			{ path: "/sessions/new", title: "New session", description: "Pick a repository and describe the task, or start from a suggestion." },
			{ path: "/sessions/:id", title: "Session", description: "The timeline with its approval gate, plan and tool calls, beside resizable editor, changes, terminal, tests and browser panes." },
			{ path: "/sessions/:id/pull-request", title: "Pull request", description: "The pull request card with every changed file’s diff, to approve the revision." },
		],
		backend: { file: "services/Sessions.ts", service: "Sessions", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Sessions.sample in services/Sessions.ts, which simulates the agent’s work"],
	},
	"personal-assistant": {
		title: "Personal assistant",
		description: "Assistants that each own task threads: describe a problem, watch the plan tick while the assistant works in its browser, and approve the outcome.",
		dir: "personal-assistant",
		entry: "PersonalAssistant",
		screens: [
			{ path: "/", title: "Workspace", description: "Assistants with their tasks, starred first, beside the newest task. On a phone, the assistants." },
			{ path: "/assistants/:assistant", title: "Assistant", description: "One assistant's tasks; on a wide screen, its newest task." },
			{ path: "/tasks/:task", title: "Task", description: "The request, the plan as a live checklist, the outcome and approvals, beside the browser and files." },
			{ path: "/new", title: "New task", description: "Pick an assistant and describe the problem; it restates the job and starts." },
		],
		backend: { file: "services/Assistants.ts", service: "Assistants", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Assistants.sample in services/Assistants.ts", "components/SamplePage.ts, which draws the sample sites (a real backend shows the live page)"],
	},
	"team-assistant": {
		title: "Team assistant",
		description: "Channels and threads where a team mentions its agent, watches it reply, approves its changes, and tunes its settings.",
		dir: "team-assistant",
		entry: "TeamAssistant",
		screens: [
			{ path: "/", title: "First channel", description: "Where people land: the first channel." },
			{ path: "/channels/:channel", title: "Channel", description: "Messages with reactions; mention the agent and its reply streams in, with approvals in line." },
			{ path: "/channels/:channel/threads/:thread", title: "Thread", description: "A thread beside its channel, or as a sheet on a phone." },
			{ path: "/settings", title: "Agent settings", description: "The agent’s name, instructions and permissions." },
		],
		backend: { file: "services/Team.ts", service: "Team", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Team.sample in services/Team.ts"],
	},
	"team-chat": {
		title: "Team chat",
		description: "Channels, DMs, threads, calls and apps for a team that keeps chat open all day: quick to switch, quiet unless it's you, and nothing lost.",
		dir: "team-chat",
		entry: "TeamChat",
		screens: [
			{ path: "/", title: "Home", description: "The conversation list on a phone; the last conversation on a wide screen." },
			{ path: "/c/:id", title: "Conversation", description: "A channel or DM: opens at the New line, with reactions, threads, files, pins and calls." },
			{ path: "/c/:id/t/:thread", title: "Thread", description: "A thread beside its conversation, or its own screen on a phone." },
			{ path: "/activity", title: "Activity", description: "Mentions, thread replies and reactions, with filters and mark read." },
			{ path: "/search", title: "Search", description: "Messages, files, channels and people, narrowed with from:, in: and has:." },
			{ path: "/dms", title: "DMs", description: "Direct and group messages." },
			{ path: "/you", title: "You", description: "Your status, availability and paused notifications." },
		],
		backend: { file: "services/Chat.ts", service: "Chat", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Chat.sample in services/Chat.ts", "replyFor in services/seed.ts and the AwaitAnswer command, which stand in for real people"],
	},
	"bot-console": {
		title: "Bot console",
		description: "A messaging app where every contact is an agent with a job: status lines, a live screen to take over, routines, and cards that wait for your OK.",
		dir: "bot-console",
		entry: "BotConsole",
		screens: [
			{ path: "/", title: "Agents", description: "Every agent as a conversation with its latest status, beside the newest one. On a phone, pinned faces over the list." },
			{ path: "/agents/:agent", title: "Conversation", description: "Messages, files, events and approval cards, beside the agent's screen, routines, memory and skills." },
			{ path: "/agents/:agent/routines/:routine", title: "Routine", description: "Turn a routine on or off, edit what it does and when, test it and read its runs." },
			{ path: "/agents/:agent/memory", title: "Memory", description: "What the agent remembers, to correct, forget or approve." },
			{ path: "/agents/:agent/skills", title: "Skills", description: "What the agent knows how to do, to turn on, accept or remove." },
			{ path: "/new", title: "New agent", description: "Pick a face and a name, or start from a suggested job." },
			{ path: "/plugins", title: "Plugins", description: "The apps every agent can work in." },
		],
		backend: { file: "services/Agents.ts", service: "Agents", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Agents.sample in services/Agents.ts", "domain/screen.ts, which draws the sample screen (real frames arrive as image URLs)"],
	},
	"design-tool": {
		title: "Design tool",
		description: "Lay out screens in frames on an infinite canvas, edit layers in the inspector, reuse components and variants, prototype, comment with your team, and hand off in inspect mode.",
		dir: "design-tool",
		entry: "DesignTool",
		screens: [
			{ path: "/", title: "File", description: "The file on its first page: pages and layers, the canvas with its tools, and the properties panel." },
			{ path: "/pages/:page", title: "Page", description: "Any page of the file, in design, prototype or inspect mode, with comments and version history beside it." },
		],
		backend: { file: "services/Design.ts", service: "Design", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Design.sample in services/Design.ts", "The collaborators' moving cursors: peerCursor in pages/FilePage.ts, once presence comes from your server"],
	},
	whiteboard: {
		title: "Whiteboard",
		description: "Run a team board: sticky notes, pens and shapes, connectors that follow what they join, frames per section, a minimap, and everyone's cursors.",
		dir: "whiteboard",
		entry: "Whiteboard",
		screens: [
			{ path: "/", title: "Board", description: "The team's retro board with its sections, notes, a flowchart and the people on it." },
		],
		backend: { file: "services/Boards.ts", service: "Boards", sample: "services/seed.ts" },
		remove: ["services/seed.ts, and Boards.sample in services/Boards.ts"],
	},
} as const satisfies Record<string, TemplateEntry>

export const starters: { readonly [K in keyof typeof entries]: TemplateEntry } = entries

/** A file of a template, from its folder: `templateSource("issue-tracker", "App.ts")`. */
export const templateSource = (dir: string, file: string) => `src/templates/${dir}/${file}`
