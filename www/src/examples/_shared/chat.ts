import type { Actor } from "../../../../src/domain/Actor.ts"
import type { ActivityItem } from "../../../../src/kit/ActivityInbox.ts"
import type { CallParticipant } from "../../../../src/kit/Call.ts"
import type { SidebarSection } from "../../../../src/kit/ChannelSidebar.ts"

// A product team's workspace, for the team chat examples: people, their sidebar, a call and the
// activity aimed at Maya.

export const now = "2026-12-01T15:00:00Z"

export const maya: Actor = { id: "maya", name: "Maya Chen", kind: "person" }
export const ben: Actor = { id: "ben", name: "Ben Okafor", kind: "person" }
export const mira: Actor = { id: "mira", name: "Mira Patel", kind: "person" }
export const dana: Actor = { id: "dana", name: "Dana Ruiz", kind: "person" }
export const lena: Actor = { id: "lena", name: "Lena Fischer", kind: "person" }

export const sections: ReadonlyArray<SidebarSection> = [
	{ id: "starred", label: "Starred", rows: [{ id: "design-crit", name: "design-crit", kind: "public", href: "#design-crit", unread: true, mentions: 1 }] },
	{ id: "launch", label: "Launch", rows: [
		{ id: "launch-q3", name: "launch-q3", kind: "private", href: "#launch-q3", unread: true },
		{ id: "incidents", name: "incidents", kind: "public", href: "#incidents", unread: true, mentions: 2 },
	] },
	{ id: "channels", label: "Channels", rows: [
		{ id: "general", name: "general", kind: "public", href: "#general" },
		{ id: "eng-platform", name: "eng-platform", kind: "public", href: "#eng-platform", draft: true },
		{ id: "random", name: "random", kind: "public", href: "#random", unread: true, muted: true },
	] },
	{ id: "dms", label: "Direct messages", rows: [
		{ id: "dm-ben", name: "Ben Okafor", kind: "dm", href: "#dm-ben", presence: "active", status: "📍", unread: true, mentions: 1 },
		{ id: "group-review", name: "Mira Patel, Dana Ruiz", kind: "group", href: "#group-review", people: [mira, dana], unread: true, mentions: 2 },
		{ id: "dm-theo", name: "Theo Grant", kind: "dm", href: "#dm-theo", presence: "away", status: "🌴" },
	] },
	{ id: "apps", label: "Apps", rows: [{ id: "app-ci", name: "CI", kind: "app", href: "#app-ci" }] },
]

export const callers: ReadonlyArray<CallParticipant> = [
	{ id: "mira", name: "Mira Patel", speaking: true },
	{ id: "dana", name: "Dana Ruiz", muted: true },
	{ id: "ben", name: "Ben Okafor" },
	{ id: "maya", name: "Maya Chen" },
]

export const activity: ReadonlyArray<ActivityItem> = [
	{ id: "a1", kind: "mention", actor: mira, context: "#design-crit", snippet: "@Maya Chen love it. Can you mock the sticky header for tomorrow's review?", at: "2026-12-01T14:10:00Z", unread: true, href: "#design-crit" },
	{ id: "a2", kind: "thread", actor: ben, others: 1, context: "#eng-platform", snippet: "Split done, build #1284 is green.", at: "2026-12-01T13:05:00Z", unread: true, href: "#eng-platform" },
	{ id: "a3", kind: "reaction", actor: lena, emoji: "🎉", context: "#launch-q3", snippet: "Hero illustration direction is set: we're going with the night-sky version ✨", at: "2026-12-01T11:40:00Z", unread: false, href: "#launch-q3" },
	{ id: "a4", kind: "mention", actor: dana, context: "#incidents", snippet: "@Maya Chen the upgrade dialog is cut off on tablets. Screenshot in the thread.", at: "2026-11-30T16:20:00Z", unread: false, href: "#incidents" },
]
