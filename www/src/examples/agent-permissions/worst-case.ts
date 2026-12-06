import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { refused } from "../../../../src/domain/Outcome.ts"
import { PlainRules, type ToolRule, ToolRules } from "../../../../src/Rules.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, bot, j, longEmail, longUrl, xiuying } from "../_shared/worst-data.ts"

const styles = stylex.create({ column: { display: "grid", gap: space.xl, inlineSize: "min(100%, 40rem)" } })

// a tool name with nowhere to break, a long description, Chinese and Arabic, a locked row, a mode it
// can't take, an inherited mode from far up, and sixty tools, so the filter shows
const tools: ReadonlyArray<ToolRule> = [
	{ id: "long", name: "create_or_update_file_contents_in_repository_with_signed_commit", description: "Writes a file to any branch, including protected ones, and signs the commit with the organization's key.", mode: "ask" },
	{ id: "inherited", name: "Send email", description: `Sends from ${longEmail}.`, inherited: { mode: "block", from: "Northwind Industries Holdings › Customer Escalations › Billing Operations" } },
	{ id: "locked", name: "Delete branches", mode: "block", lockedReason: "Blocked by your organization's security policy since March 2019. Ask an owner to change it." },
	{ id: "unavailable", name: "Read issues", mode: "allow", unavailable: { block: "Required for sessions to start. Without it the agent can't see what it's asked to do." } },
	{ id: "cjk", name: "請求書を送信", description: "取引先に請求書をメールで送ります。", mode: "ask" },
	{ id: "rtl", name: "إرسال الفاتورة", mode: "allow" },
	...Array.from({ length: 60 }, (_, i): ToolRule => ({ id: `tool-${i}`, name: `list_resource_${i + 1}`, mode: i % 2 === 0 ? "allow" : "ask" })),
]

export const AgentPermissionsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		ToolRules(h, {
			key: "tools",
			props: {
				agentId: "rules-worst",
				label: "git.northwind-industries-holdings.example.com",
				description: "What the coding agent may do in every repository of the Customer Escalations organization without asking first.",
				rules: tools,
				can: ["edit"],
				note: "Pushing to main, deleting anything and sending money always ask, whatever is set here.",
				outcomes: [refused("long", "Only an organization owner can change how signed commits are made. Ask one of the 3 owners.")],
			},
		}),
		PlainRules(h, {
			key: "plain",
			props: {
				agentId: "plain-rules-worst",
				label: `${bot.name} rules`,
				precedence: "When a Never rule, an Ask first rule and an Allow rule all match, Never wins, then Ask first.",
				timeZone: "UTC",
				maxLength: 1000,
				can: ["edit"],
				lists: [
					{
						id: "allow",
						label: "Allow",
						limit: 3,
						rules: [
							{ id: "a1", text: `Read anything under ${longUrl}`, actor: aleksandra, at: "2019-02-28T09:00:00Z" },
							{ id: "a2", text: "回复客户时使用中文，并抄送王秀英。", actor: xiuying, at: "2026-12-01T11:59:00Z" },
							{ id: "a3", text: "x", actor: j },
						],
					},
					{ id: "ask", label: "Ask first", rules: [{ id: "q1", text: "أرسل الفواتير إلى العملاء بعد موافقة الفريق" }] },
					{ id: "never", label: "Never", description: "The agent stops and tells you why.", rules: [], placeholder: "Refund more than €1,284,999.99 to one customer" },
				],
				recent: [
					{ id: "c1", text: `Email ${longEmail} about all 1,284 overdue invoices at once`, result: "Stopped by Aleksandra Wiśniewska-Kowalczyk, 3 minutes ago", list: "never" },
				],
			},
		}),
	)

export const example = { title: "Worst case" }
