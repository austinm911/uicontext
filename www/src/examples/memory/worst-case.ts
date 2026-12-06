import type { Html } from "effect/ui/html"
import { type MemoryEntry, MemoryViewer } from "../../../../src/Memory.ts"
import { aleksandra, germanLabel, longEmail, longTitle, longUrl } from "../_shared/worst-data.ts"

// a long entry, an address and a link with nowhere to break, Chinese and Arabic, emoji, one letter,
// no date or source, a date years back, a read-only entry, one that failed, and sixty more
const entries: ReadonlyArray<MemoryEntry> = [
	{ id: "proposed", text: `${longTitle}. Send corrected invoices to ${longEmail}.`, state: "proposed", author: `Learned from ${aleksandra.name}'s escalation`, savedAt: "2026-12-01T11:59:00Z" },
	{ id: "url", text: longUrl, state: "remembered", group: `${germanLabel} und Arbeitsabläufe`, source: { label: longUrl, href: longUrl }, savedAt: "2019-02-28T08:00:00Z" },
	{ id: "cjk", text: "王秀英さんへの連絡は午前中のみ、メールではなく電話で。", state: "remembered", group: "人と場所", source: { label: "チャット" }, savedAt: "2026-11-30T23:59:00Z" },
	{ id: "rtl", text: "يفضّل نور الهدى الاجتماعات القصيرة صباح يوم الأحد.", state: "remembered", group: "人と場所" },
	{ id: "emoji", text: "🦊🎉🛫", state: "remembered", group: "人と場所", author: "🦊 Fox" },
	{ id: "one", text: "J", state: "remembered", group: "Work", readOnly: "Workspace notes are read-only in a private channel." },
	{ id: "failed", text: "Expense reports go to Ben Okafor in finance by the 3rd.", state: "remembered", group: "Work", error: "Couldn't save the last change. The server didn't answer." },
	...Array.from({ length: 60 }, (_, i): MemoryEntry => ({ id: `note-${i}`, text: `Vendor ${i + 1} invoices go to the Northwind accounts team.`, state: "remembered", group: "Work", savedAt: "2026-10-01T09:00:00Z" })),
]

export const MemoryWorstCase = <M>(h: Html.H<M>) =>
	MemoryViewer(h, {
		props: {
			id: "worst",
			agentId: "memory-worst",
			label: "What the Relay Customer Escalations Assistant remembers about you and your team",
			entries,
			memory: { state: "locked", note: "Your admin turned memory on for everyone in the Customer Escalations workspace." },
			notice: { tone: "warning", text: "Changes here also apply to the assistant in email, chat and the mobile app.", href: "#settings", linkLabel: "Memory settings" },
			can: ["correct", "forget", "approve", "reset", "import"],
			resetScope: { count: 1_284, description: "All 1,284 notes, including the 1,217 not shown here." },
			refusal: "This memory changed while you were editing it. Review the latest version and try again.",
			timeZone: "Pacific/Kiritimati",
		},
	})

export const example = { title: "Worst case" }
