import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Approval } from "../../../../src/Approval.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { bot, christopher, longEmail, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 30rem)" },
})

const body = Array.from({ length: 40 }, (_, i) => `Line ${i + 1}: refund €1,234,567.89 to account DE89370400440532013000 for invoice ${10_000 + i}.`).join("\n")

const choices = [
	{ id: "deny", label: "Deny", answered: "Denied", dismiss: true },
	{ id: "once", label: "Allow this one time only", answered: "Allowed once" },
	{ id: "always", label: "Always allow for this workspace", answered: "Always allowed", primary: true },
]

// an email with nowhere to break, a 40-line body, a long command, a long agent name; Arabic; answered by a long name
export const ApprovalWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Approval(h, {
			key: "worst-long",
			props: {
				id: "worst-long",
				title: `Send “${longTitle}” to ${longEmail}`,
				fields: [
					{ label: "To", value: longEmail },
					{ label: "Link", value: longUrl },
					{ label: "Command", value: "curl -X POST https://api.example.com/v1/refunds/batch --data-binary @refunds-2026-12-01T09:41:00Z.jsonl", kind: "code" },
					{ label: "Body", value: body, kind: "long" },
				],
				digest: "worst-long:v1",
				actor: bot,
				tool: "billing.refunds.createBatchForEuropeanUnionInvoices",
				choices,
				can: ["answer"],
				expires: "Expires in 29 days, 23 hours",
				timeZone: "UTC",
				state: { _tag: "Pending" },
			},
		}),
		Approval(h, {
			key: "worst-rtl",
			props: {
				id: "worst-rtl",
				title: "إرسال الفاتورة إلى العميل",
				fields: [{ label: "المبلغ", value: "١٬٢٨٤٫٠٠ ر.س" }],
				digest: "worst-rtl:v1",
				actor: bot,
				choices,
				can: ["answer"],
				timeZone: "UTC",
				state: { _tag: "Answered", choice: "always", actor: christopher, at: "2026-12-01T09:41:00Z" },
			},
		}),
		Approval(h, {
			key: "worst-retired",
			props: {
				id: "worst-retired",
				title: "X",
				fields: [],
				digest: "worst-retired:v1",
				actor: bot,
				choices,
				can: [],
				timeZone: "UTC",
				state: { _tag: "Retired", reason: "Stopped: a newer request from the same run replaced this one before anyone answered it" },
			},
		}),
	)

export const example = { title: "Worst case" }
