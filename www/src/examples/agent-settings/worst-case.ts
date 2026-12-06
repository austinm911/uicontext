import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { AgentEditor } from "../../../../src/AgentEditor.ts"
import { refused } from "../../../../src/domain/Outcome.ts"
import { sx } from "../../../../src/Sx.ts"
import { bot, germanLabel, longEmail, longFile, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 44rem)" } })

const instructions = [
	`Answer escalations sent to ${longEmail} in the customer's own language: English, Deutsch, 日本語 or العربية.`,
	`Read ${longUrl} before you answer anything about invoices.`,
	"Never promise a refund, a date or a credit. If the customer is angry, hand off to the on-call person and say who it is.",
	"Quote the article you used. ".repeat(48).trim(),
].join("\n")

// a long name with no picture, instructions near the limit, a model note that runs long, a tool name
// with nowhere to break, 24 sources, a refused save and deleting that asks for the name
export const AgentSettingsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		AgentEditor(h, {
			props: {
				id: "worst",
				agentId: "agent-editor-worst",
				name: bot.name,
				description: "",
				instructions: {
					value: instructions,
					maxLength: 2000,
					tokens: [
						{ insert: "{Customer}", label: "Customer" },
						{ insert: "{Customer's legal entity and registration number}", label: "Customer's legal entity and registration number" },
						{ insert: "{会社名}", label: "会社名" },
					],
				},
				model: {
					value: "deep",
					options: [
						{ value: "fast", label: "Fast", note: "1x" },
						{ value: "deep", label: "Deep reasoning with extended context and web citations", note: "128x", description: "Reads every source before it answers, which can take several minutes per reply." },
						{ value: "rtl", label: "نموذج سريع", note: "2x", disabled: "Your admin turned this model off for the Customer Escalations workspace." },
					],
				},
				tools: {
					items: [
						{ id: "unbroken", label: `${germanLabel}verwaltung`, on: true },
						{ id: "refund", label: "Issue refunds up to €1,284,999.99", description: "Writes to the ledger. Every refund is logged.", on: false, disabled: "Your admin keeps refunds with people." },
						{ id: "emoji", label: "📬", on: false },
					],
				},
				knowledge: {
					addLabel: "Add source",
					items: [
						{ id: "file", label: longFile, detail: "PDF · 212 pages", href: "#file" },
						{ id: "cjk", label: "製品マニュアル（最新版）", detail: "Page · 1,284 subpages" },
						...Array.from({ length: 22 }, (_, i) => ({ id: `article-${i}`, label: `Help center article ${i + 1}` })),
					],
				},
				version: { state: "changed", label: "v1284", note: "Replies in progress keep the version they started with, which can be up to 1,283 versions behind." },
				can: ["edit", "publish", "delete"],
				outcome: refused("save", "Someone else saved this agent while you were editing. Copy your changes, reload, and try again."),
				deletion: { consequences: "Deleting removes its 1,284 conversations, its 24 sources and every routine that runs it. This can't be undone.", confirmName: true },
			},
		}),
	)

export const example = { title: "Worst case" }
