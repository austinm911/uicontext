import type { ChatModel, ChatProject, ConversationSummary } from "../../../../src/domain/Chat.ts"

// Sample data for the AI chat items: the models a person picks from, and a sidebar's worth of chats.

export const chatModels: ReadonlyArray<ChatModel> = [
	{ id: "quill-4", name: "Quill 4", group: "Quill", description: "Careful answers, code and documents", capabilities: ["vision", "reasoning", "tools"], context: 200_000, price: { input: 3, output: 15 } },
	{ id: "quill-4-mini", name: "Quill 4 Mini", group: "Quill", description: "Quick everyday questions", capabilities: ["fast", "vision"], context: 128_000, price: { input: 0.25, output: 1.25 } },
	{ id: "quill-4-deep", name: "Quill 4 Deep", group: "Quill", description: "Hard problems: proofs, plans, debugging", capabilities: ["reasoning", "tools"], context: 200_000, price: { input: 15, output: 75 } },
	{ id: "ember-pro", name: "Ember Pro", group: "Ember", description: "Long documents and whole codebases", capabilities: ["vision", "files"], context: 1_000_000, price: { input: 2.5, output: 10 } },
	{ id: "ember-flash", name: "Ember Flash", group: "Ember", description: "Fast and cheap at any length", capabilities: ["fast", "files"], context: 1_000_000, price: { input: 0.1, output: 0.4 } },
	{ id: "atlas-vision", name: "Atlas Vision", group: "Open models", capabilities: ["vision", "reasoning"], context: 64_000, price: { input: 1, output: 4 }, unavailable: "On the Pro plan" },
]

/** The time the sample chats are written against. */
export const chatNow = "2026-11-30T16:00:00.000Z"

const hoursAgo = (hours: number) => new Date(Date.parse(chatNow) - hours * 3_600_000).toISOString()

export const chatProjects: ReadonlyArray<ChatProject> = [
	{ id: "launch", name: "Q1 launch" },
	{ id: "thesis", name: "Thesis: urban heat islands" },
]

export const chatList: ReadonlyArray<ConversationSummary> = [
	{ id: "crdts", title: "Explain CRDTs to a new engineer", updatedAt: hoursAgo(30), pinned: true },
	{ id: "launch-plan", title: "Six-week launch plan", updatedAt: hoursAgo(26), project: "launch" },
	{ id: "pricing", title: "Pricing page copy, three tiers", updatedAt: hoursAgo(52), project: "launch", shared: true },
	{ id: "heat", title: "Sources on surface temperature in Phoenix", updatedAt: hoursAgo(74), project: "thesis" },
	{ id: "webhooks", title: "Retry logic for webhook deliveries", updatedAt: hoursAgo(0.5) },
	{ id: "sqlite", title: "Postgres or SQLite for the admin tool", updatedAt: hoursAgo(3) },
	{ id: "standup", title: "Rewrite standup notes for the exec update", updatedAt: hoursAgo(20) },
	{ id: "window", title: "SQL window function for running totals", updatedAt: hoursAgo(99) },
	{ id: "lisbon", title: "Lisbon trip: three days, no car", updatedAt: hoursAgo(130) },
	{ id: "k8s", title: "Why is my pod stuck in CrashLoopBackOff?", updatedAt: hoursAgo(640) },
	{ id: "contract", title: "Plain-language summary of the vendor contract", updatedAt: hoursAgo(1_600) },
	{ id: "onboarding", title: "Onboarding checklist for new hires", updatedAt: hoursAgo(8_200) },
]
