import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Redacted } from "effect"
import { ShownOnce, Vault, type VaultItem } from "../../../../src/Secret.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, bot, christopher, fox, germanLabel, j, longEmail, xiuying } from "../_shared/worst-case.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 360px)", display: "flex", flexDirection: "column", gap: space.xl } })

// a long name with nowhere to break, an address in its detail, eight scopes, a long warning, one
// long German word, a one-letter name saved by nobody, emoji, Chinese and Arabic, a value saved far
// in the past and one far in the future, an agent's note, a locked secret, then 40 more
const items: ReadonlyArray<VaultItem> = [
	{
		id: "long",
		name: "NORTHWIND_INDUSTRIES_HOLDINGS_PROCUREMENT_SERVICE_WEBHOOK_SIGNING_SECRET",
		kind: "Signing secret",
		detail: `procurement.example.com · ${longEmail}`,
		scopes: ["Production", "Preview", "Staging", "Development", "eu-central-1", "ap-southeast-1", "us-east-1", "QA"],
		expires: "Expires Dec 31, 2099",
		saved: { at: "2026-10-14T09:12:00Z", actor: christopher, hint: "ends in 4f2a" },
		usedBy: "Used by 1,284 workflows",
		can: ["replace", "rotate", "remove"],
		rotateWarning: "The old secret keeps working for 24 hours, then the 1,284 workflows that sign webhooks with it need the new one, or vendors in 12 countries stop getting paid.",
	},
	{ id: "german", name: germanLabel, kind: "Token", saved: { at: "2026-11-02T16:40:00Z", actor: aleksandra } },
	{ id: "x", name: "X", saved: { at: "1999-01-01T00:00:00Z" }, expired: true, expires: "Expired Jan 1, 2000" },
	{ id: "emoji", name: "🦊 FOX_MAIL_PASSWORD", kind: "Login", saved: { at: "2026-11-30T23:59:00Z", actor: fox, hint: "ends in 🎉" } },
	{ id: "cjk", name: "企业微信密钥", kind: "API key", saved: { at: "2026-11-01T08:00:00Z", actor: xiuying } },
	{ id: "rtl", name: "مفتاح الدفع", kind: "API key", saved: { at: "2026-11-01T08:00:00Z", actor: j } },
	{
		id: "agent",
		name: "SEARCH_INDEX_TOKEN",
		saved: { at: "2026-12-01T11:59:00Z", actor: bot },
		agentNote: { actor: bot, body: "Rotated after 1,284 failed requests from an unknown address; nothing else changed." },
	},
	{ id: "locked", name: "SHARED_BILLING_KEY", saved: { at: "2026-06-01T00:00:00Z", actor: aleksandra }, lockedReason: "Shared by Aleksandra Wiśniewska-Kowalczyk from the Northwind Industries Holdings workspace; only she can change it" },
	...Array.from({ length: 40 }, (_, i): VaultItem => ({ id: `flag-${i}`, name: `SERVICE_${String(i + 1).padStart(2, "0")}_KEY`, saved: { at: "2026-09-01T00:00:00Z" } })),
]

export const SecretsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ShownOnce(h, {
			props: {
				label: "New NORTHWIND_INDUSTRIES_HOLDINGS_PROCUREMENT_SERVICE_WEBHOOK_SIGNING_SECRET",
				value: Redacted.make(`whsec_${"9f8e7d6c5b4a3928".repeat(6)}`),
				description: "Copy it now. It won’t be shown again.",
				doneLabel: "Done",
			},
		}),
		Vault(h, { key: "hard", props: { label: "Secrets", agentId: "vault-worst", items, addLabel: "Add secret", timeZone: "Pacific/Kiritimati" } }),
		Vault(h, { key: "empty", props: { label: "Preview secrets", agentId: "vault-worst-empty", items: [] } }),
	)

export const example = { title: "Worst case" }
