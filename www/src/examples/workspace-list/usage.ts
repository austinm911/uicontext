import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type WorkspaceGroup, WorkspaceList } from "../../../../src/kit/WorkspaceList.ts"

const Message = UiSchema.TaggedEnum({
	RequestedOpenList: { href: Schema.String },
	RequestedArchiveList: { workspace: Schema.String },
	RequestedNewList: { group: Schema.String },
	RequestedToggleGroupList: { group: Schema.String, collapsed: Schema.Boolean },
})

// one group per repository; the app decides each row's status from its agent, branch and checks
export const Sidebar = (h: Html.H<typeof Message.Type>, groups: ReadonlyArray<WorkspaceGroup>, current: string) =>
	WorkspaceList(h, {
		props: { label: "Workspaces", groups, current, archivable: true, newShortcut: "n" },
		onEmit: {
			RequestedOpen: ({ href }) => Message.RequestedOpenList({ href }),
			RequestedArchive: ({ workspace }) => Message.RequestedArchiveList({ workspace }),
			RequestedNew: ({ group }) => Message.RequestedNewList({ group }),
			RequestedToggleGroup: ({ group, collapsed }) => Message.RequestedToggleGroupList({ group, collapsed }),
		},
	})
