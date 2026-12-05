import type { ActivityItem } from "../../../../src/kit/ActivityInbox.ts"
import { ben, dana, lena, mira } from "./chat.ts"

// The mentions, replies and reactions aimed at Maya.

export const activity: ReadonlyArray<ActivityItem> = [
	{ id: "a1", kind: "mention", actor: mira, context: "#design-crit", snippet: "@Maya Chen love it. Can you mock the sticky header for tomorrow's review?", at: "2026-12-01T14:10:00Z", unread: true, href: "#design-crit" },
	{ id: "a2", kind: "thread", actor: ben, others: 1, context: "#eng-platform", snippet: "Split done, build #1284 is green.", at: "2026-12-01T13:05:00Z", unread: true, href: "#eng-platform" },
	{ id: "a3", kind: "reaction", actor: lena, emoji: "🎉", context: "#launch-q3", snippet: "Hero illustration direction is set: we're going with the night-sky version ✨", at: "2026-12-01T11:40:00Z", unread: false, href: "#launch-q3" },
	{ id: "a4", kind: "mention", actor: dana, context: "#incidents", snippet: "@Maya Chen the upgrade dialog is cut off on tablets. Screenshot in the thread.", at: "2026-11-30T16:20:00Z", unread: false, href: "#incidents" },
]
