import type { Html } from "effect/ui/html"
import { AuditLog, type AuditEntry } from "../../../../src/Audit.ts"
import { aleksandra, bot, christopher, fox, germanLabel, j, longTitle, longUrl, ngocHan, worstActors, xiuying } from "../_shared/worst-data.ts"

// long names acting for others, an action and a target that wrap, a URL with nowhere to break, a
// long refusal, one long German word, a one-letter name with nothing else, emoji, Chinese and
// Arabic, a far past and far future, then 40 more of 10,000
const hard: ReadonlyArray<AuditEntry> = [
	{
		id: "long",
		at: "2026-12-01T11:59:00Z",
		actor: bot,
		onBehalfOf: christopher,
		via: "MCP",
		action: "Tried to change the spend limit for every workspace in Northwind Industries Holdings",
		kind: "settings",
		target: { label: longTitle, href: "#long" },
		place: longUrl,
		result: { status: "refused", reason: "Over the spend limit an owner set for agents acting for members, and outside the hours agents may change billing" },
		detail: "1,284,000.00 credits",
		rowAction: "Revoke access",
	},
	{ id: "german", at: "2026-11-30T08:00:00Z", actor: aleksandra, action: `Changed ${germanLabel}`, kind: "settings", place: germanLabel, result: { status: "succeeded" } },
	{ id: "j", at: "2026-11-29T00:00:00Z", actor: j, action: "x", result: { status: "info" } },
	{ id: "emoji", at: "2026-11-28T12:00:00Z", actor: fox, action: "🎉 Shipped the release", place: "#🚀-launches", result: { status: "succeeded", label: "Approved by Đặng Thị Ngọc Hân" } },
	{ id: "cjk", at: "2026-11-27T12:00:00Z", actor: xiuying, action: "更改了通知设置", place: "设置", result: { status: "failed", reason: "权限不足" } },
	{ id: "rtl", at: "2026-11-26T12:00:00Z", actor: { id: "noor", name: "نور الهدى", kind: "person" }, action: "غيّرت إعدادات الإشعارات", result: { status: "waiting" } },
	{ id: "future", at: "2099-12-31T23:59:00Z", actor: ngocHan, action: "Scheduled a sign-in key rotation", kind: "session", result: { status: "queued" } },
	{ id: "past", at: "1999-01-01T00:00:00Z", actor: ngocHan, action: "Created the workspace", result: { status: "succeeded" } },
	...Array.from({ length: 40 }, (_, i): AuditEntry => {
		const actor = worstActors[i % worstActors.length]!
		return { id: `e${i}`, at: `2026-10-${String((i % 28) + 1).padStart(2, "0")}T09:00:00Z`, actor, action: "Signed in", kind: "session", result: { status: "succeeded" } }
	}),
]

export const AuditLogWorstCase = <M>(h: Html.H<M>) =>
	AuditLog(h, {
		props: {
			agentId: "audit-worst",
			label: "Audit log",
			entries: hard,
			total: 10_000,
			hasMore: true,
			filters: [
				{ id: "who", label: "Who", field: "actor", options: worstActors.map((a) => ({ value: a.id, label: a.name })) },
				{ id: "kind", label: germanLabel, field: "kind", options: [{ value: "settings", label: "Settings" }, { value: "session", label: "Sign-ins" }] },
			],
			search: { placeholder: "Person, action or place" },
			exportFormats: ["csv", "json"],
			timeZone: "Pacific/Kiritimati",
		},
	})

export const example = { title: "Worst case", stage: "fill" }
