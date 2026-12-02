import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AuditLog, type AuditEntry } from "../../../../src/kit/Audit.ts"

const Message = UiSchema.TaggedEnum({
	FilteredAudit: { selected: Schema.Record(Schema.String, Schema.String) },
	RequestedMoreAudit: {},
})

export const WorkspaceAudit = (
	h: Html.H<typeof Message.Type>,
	entries: ReadonlyArray<AuditEntry>,
	selected: Readonly<Record<string, string>>,
	hasMore: boolean,
) =>
	AuditLog(h, {
		props: {
			label: "Audit log",
			entries,
			hasMore,
			selected,
			filters: [{ id: "who", label: "Who", field: "actorKind", options: [{ value: "agent", label: "Agents" }] }],
		},
		onEmit: {
			RequestedFilters: ({ selected }) => Message.FilteredAudit({ selected }),
			RequestedMore: () => Message.RequestedMoreAudit(),
			RequestedQuery: () => undefined,
			RequestedExport: () => undefined,
			RequestedRowAction: () => undefined,
		},
	})
