import type { Html } from "@effect/ui/html"
import { AuditLog } from "../../../../src/kit/Audit.ts"

// A workspace whose log has nothing in it yet.

export const EmptyLog = <M>(h: Html.H<M>) =>
	AuditLog(h, {
		props: {
			agentId: "audit-empty",
			label: "Audit log",
			entries: [],
			emptyTitle: "Nothing recorded yet",
			emptyHint: "Sign-ins, setting changes and every agent action show here.",
		},
		onEmit: {
			RequestedFilters: () => undefined,
			RequestedQuery: () => undefined,
			RequestedExport: () => undefined,
			RequestedMore: () => undefined,
			RequestedRowAction: () => undefined,
		},
	})

export const example = { title: "Empty", description: "A new workspace's log says what will show up in it.", order: 3 }
