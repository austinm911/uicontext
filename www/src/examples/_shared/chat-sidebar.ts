import type { SidebarSection } from "../../../../src/kit/ChannelSidebar.ts"
import { dana, mira } from "./chat.ts"

// The team chat sidebar: starred, a custom section, channels, direct messages and apps.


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
