// Every block: one screen, its source file and the other files worth reading beside it (`files`),
// the catalog group it sits in, and the components it's made from.

export const blockCategories = {
	apps: { title: "Work apps", intro: "Screens from the app templates: a list with a detail pane, runs, a dashboard and an agent." },
	auth: { title: "Sign in and accounts", intro: "Every screen between a visitor and a signed-in member, with real inputs, autofill and the errors a server sends." },
	onboarding: { title: "Onboarding", intro: "The first minutes in a new workspace: set it up, learn the next steps, find the features." },
	billing: { title: "Billing", intro: "Plans, checkout and the billing page, ready for your payment provider." },
	settings: { title: "Settings", intro: "The account and workspace pages every product needs." },
	notifications: { title: "Notifications", intro: "What changed, grouped by day, from a bell in the header." },
	states: { title: "Errors and empty states", intro: "What people see when something is missing, broken or not theirs." },
} as const
export type BlockCategory = keyof typeof blockCategories

const auth = ["src/blocks/saas/AuthFrame.ts"]

export const blocks = {
	"issue-workspace": {
		title: "Issue workspace",
		description: "Search and triage issues, then edit a record beside the list.",
		category: "apps",
		source: "src/blocks/IssueWorkspace.ts",
		files: ["src/blocks/WorkspaceFrame.ts"],
		uses: ["form-controls", "detail"],
	},
	"automation-runs": {
		title: "Automation runs",
		description: "Find failed runs, inspect step outputs, and replay an execution.",
		category: "apps",
		source: "src/blocks/AutomationRuns.ts",
		files: ["src/blocks/WorkspaceFrame.ts"],
		uses: ["runs", "steps", "form-controls"],
	},
	dashboard: {
		title: "Dashboard",
		description: "Key numbers, recurring revenue, customers by plan and support load, scoped by one range control.",
		category: "apps",
		source: "src/blocks/Dashboard.ts",
		files: [],
		uses: ["stat", "area-chart", "pie-chart", "bar-chart", "segmented-control"],
	},
	"agent-workspace": {
		title: "Agent workspace",
		description: "Send instructions and review an agent’s proposed action in the same workspace.",
		category: "apps",
		source: "src/blocks/AgentWorkspace.ts",
		files: ["src/blocks/WorkspaceFrame.ts"],
		uses: ["thread", "composer", "approval"],
	},
	"assistant-panel": {
		title: "Assistant panel",
		description: "Ask an assistant beside your work, and accept or undo the changes it proposes.",
		category: "apps",
		source: "src/blocks/AssistantPanel.ts",
		files: [],
		uses: ["thread", "composer", "diff", "suggest"],
	},
	"sign-in": {
		title: "Sign in",
		description: "Email and password, a passkey or single sign-on, or a one-time link by email.",
		category: "auth",
		source: "src/blocks/saas/SignIn.ts",
		files: [...auth, "src/blocks/saas/Password.ts"],
		uses: ["form-controls", "checkbox", "button"],
	},
	"sign-in-split": {
		title: "Sign in, split",
		description: "The sign-in form beside a customer’s words, folding to one column on a phone.",
		category: "auth",
		source: "src/blocks/saas/SignIn.ts",
		files: auth,
		uses: ["form-controls", "checkbox", "button"],
	},
} as const
