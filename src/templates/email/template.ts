import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "email",
	order: 75,
	title: "Inkwell",
	description: "Get to inbox zero calmly: a split inbox, triage from the keyboard, snooze, labels and search, compose windows that never lose a draft, and Undo for everything, sending included.",
	dir: "email",
	entry: "EmailTemplate",
	screens: [
		{ path: "/", title: "Inbox", description: "Important and Other, threads grouped by day, j/k to move, e to archive, # to delete, s to star, l to label, b to snooze, z to undo. Swipe rows on touch." },
		{ path: "/mail/:box/:id", title: "Conversation", description: "Earlier messages and quoted text folded, attachment previews, invitations to answer, unsubscribe, block and print." },
		{ path: "/search", title: "Search", description: "Words and operators (from:, to:, has:attachment, is:unread, before:, after:, in:, label:) with suggestions, grouped by where the mail lives." },
		{ path: "/settings/:tab", title: "Settings", description: "Signatures, filters that show what they match, and a vacation reply." },
	],
	backend: { file: "services/Mail.ts", service: "Mail", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Mail.sample in services/Mail.ts"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
