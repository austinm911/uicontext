import { Command, Component, UiSchema } from "effect/ui"
import { Html, HtmlFiles } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { AuditLog, type AuditFilter, auditToCsv, filterAudit } from "../../../../src/Audit.ts"
import { auditEntries } from "../_shared/workspace.ts"
import { only } from "../../../../src/Emit.ts"

// Three hundred entries filtered and searched in memory, 25 at a time. Export makes a CSV of
// every match, not only the rows on screen. With a server, send the filters and the search with
// the request instead.

const all = auditEntries(300)
const PAGE = 25

const filters: ReadonlyArray<AuditFilter> = [
	{
		id: "who",
		label: "Who",
		field: "actorKind",
		options: [
			{ value: "person", label: "People" },
			{ value: "agent", label: "Agents" },
			{ value: "routine", label: "Routines" },
			{ value: "integration", label: "Integrations" },
		],
	},
	{
		id: "outcome",
		label: "Outcome",
		field: "status",
		options: [
			{ value: "succeeded", label: "Done" },
			{ value: "failed", label: "Failed" },
			{ value: "refused", label: "Refused" },
			{ value: "waiting", label: "Held" },
		],
	},
]

const Message = UiSchema.TaggedEnum({
	FilteredLog: { selected: Schema.Record(Schema.String, Schema.String) },
	SearchedLog: { query: Schema.String },
	RequestedMoreLog: {},
	ExportedLog: { format: Schema.Literals(["csv", "json"]), selected: Schema.Record(Schema.String, Schema.String), query: Schema.String },
})

// A real app asks its server for the file; here it's made from the entries in memory.
const DownloadLog = Command.make(
	"DownloadLog",
	{ args: { format: Schema.Literals(["csv", "json"]), selected: Schema.Record(Schema.String, Schema.String), query: Schema.String } },
	({ format, selected, query }) => {
		const rows = filterAudit(all, filters, selected, query)
		const file =
			format === "csv"
				? new File([auditToCsv(rows)], "audit-log.csv", { type: "text/csv" })
				: new File([JSON.stringify(rows, null, 2)], "audit-log.json", { type: "application/json" })
		return HtmlFiles.download(file).pipe(Effect.as(Component.noop))
	},
)

export const AuditDemo = Html.component({
	name: "AuditDemo",
	model: Schema.Struct({ selected: Schema.Record(Schema.String, Schema.String), query: Schema.String, shown: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ selected: {}, query: "", shown: PAGE }),
	update: {
		FilteredLog: ($, { selected }) => $.evolve({ selected, shown: PAGE }),
		SearchedLog: ($, { query }) => $.evolve({ query, shown: PAGE }),
		RequestedMoreLog: ($) => $.evolve({ shown: (n) => n + PAGE }),
		ExportedLog: ($, args) => $.run(DownloadLog.make(args)),
	},
	view: (h, model) => {
		const matching = filterAudit(all, filters, model.selected, model.query)
		return AuditLog(h, {
			props: {
				agentId: "audit-demo",
				label: "Audit log",
				entries: matching.slice(0, model.shown),
				total: matching.length,
				hasMore: matching.length > model.shown,
				filters,
				selected: model.selected,
				search: { placeholder: "Person, action or place" },
				query: model.query,
				exportFormats: ["csv", "json"],
				timeZone: "Europe/Lisbon",
				locale: "en-GB",
			},
			onEmit: only({
				RequestedFilters: ({ selected }) => Message.FilteredLog({ selected }),
				RequestedQuery: ({ query }) => Message.SearchedLog({ query }),
				RequestedMore: () => Message.RequestedMoreLog(),
				RequestedExport: (args) => Message.ExportedLog(args),
			}),
		})
	},
})

export const example = { title: "Audit log", description: "Search, filter, load older entries and export what matches.", stage: "fill", uses: "members" }
