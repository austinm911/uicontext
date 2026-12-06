import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type CatalogConnector, ConnectorCatalog } from "../../../../src/Connect.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail } from "../_shared/worst-case.ts"

const styles = stylex.create({ frame: { display: "grid", gap: space.xl, inlineSize: "100%" } })

// a long name and description, an address with nowhere to break, ten permissions, a long warning,
// one long German category, a one-letter name with nothing else, emoji, Chinese and Arabic, every
// status that needs words, then 60 more to search through
const hard: ReadonlyArray<CatalogConnector> = [
	{
		id: "long",
		name: "Northwind Industries Holdings Procurement and Vendor Management Suite",
		category: "Procurement",
		description: "Read every purchase order, invoice, vendor record and contract across all subsidiaries, and post approvals back.",
		status: "connected",
		account: longEmail,
		owner: "Aleksandra Wiśniewska-Kowalczyk",
		usedBy: "Used by 1,284 workflows",
		permissions: Array.from({ length: 10 }, (_, i) => `Read and write purchase orders in subsidiary ${i + 1}`),
		can: ["connect", "disconnect"],
		disconnectWarning: "1,284 workflows pause, and 37 scheduled payments to vendors in 12 countries won’t be approved until you connect again.",
	},
	{ id: "german", name: germanLabel, category: germanLabel, status: "limited", detail: "Nur Lesezugriff: ein Administrator hat Schreibzugriff entfernt.", can: ["connect", "disconnect"] },
	{ id: "x", name: "X", status: "available", can: ["connect"] },
	{ id: "emoji", name: "🦊 Fox Mail", category: "Communication", status: "expired", account: "fox@example.com", detail: "Sign-in expired on 31 Dec 1999. Every workflow that sends email is paused.", can: ["connect", "disconnect"] },
	{ id: "cjk", name: "企业微信", category: "Communication", description: "读取你选择的频道并发布回复。", status: "failed", detail: "连接失败：请稍后再试。", can: ["connect"] },
	{ id: "rtl", name: "الدردشة", category: "Communication", description: "اقرأ القنوات التي تختارها وانشر الردود.", status: "requested", can: [] },
	{ id: "locked", name: "Data Warehouse", category: "Data", status: "unavailable", lockedReason: "Turned off by an owner of Northwind Industries Holdings for every workspace in Asia-Pacific until the security review ends" },
	...Array.from({ length: 60 }, (_, i): CatalogConnector => ({ id: `app-${i}`, name: `App ${i + 1}`, category: `Category ${(i % 6) + 1}`, status: "available", can: ["connect"] })),
]

export const ConnectionsWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		ConnectorCatalog(h, { key: "hard", props: { label: "Connections", agentId: "connections-worst", connectors: hard, searchable: true } }),
		ConnectorCatalog(h, { key: "rows", props: { label: "Connected", agentId: "connections-worst-rows", connectors: hard.slice(0, 7), layout: "row" } }),
		ConnectorCatalog(h, { key: "empty", props: { label: "Nothing yet", agentId: "connections-worst-empty", connectors: [] } }),
	)

export const example = { title: "Worst case", stage: "fill" }
