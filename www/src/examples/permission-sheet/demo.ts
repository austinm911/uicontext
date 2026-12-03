import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type AppAccess, type AppPermission, PermissionList } from "../../../../src/kit/PermissionSheet.ts"
import { sx } from "../../../../src/Sx.ts"

export const example = {
	title: "Permissions per app",
	description: "Always allow, Ask first or Never for each app; an app that isn't connected says so and can't change. On a narrow screen the choice moves under the app.",
	order: 1,
}

const Access = Schema.Literals(["always", "ask", "never"])
const Message = UiSchema.TaggedEnum({ ChangedAccess: { app: Schema.String, access: Access } })

const apps: ReadonlyArray<Omit<AppPermission, "access">> = [
	{ id: "files", name: "Files", mark: { letter: "F", tone: "blue" }, description: "Read and edit files in your drive" },
	{ id: "mail", name: "Mail", mark: { letter: "M", tone: "red" }, description: "Read, draft and send email" },
	{ id: "chat", name: "Team chat", mark: { letter: "T", tone: "purple" }, description: "Read channels and post messages" },
	{ id: "crm", name: "CRM", mark: { letter: "R", tone: "yellow" }, description: "Read accounts and deals", disconnected: true },
]

const styles = stylex.create({ frame: { width: "min(100%, 40rem)" } })

export const AppPermissions = Html.component({
	name: "PermissionListExample",
	model: Schema.Struct({ access: Schema.Record(Schema.String, Access) }),
	message: Message,
}).make({
	init: () => ({ access: { files: "always", mail: "ask", chat: "ask", crm: "ask" } }),
	update: { ChangedAccess: ($, { app, access }) => $.evolve({ access: (all) => ({ ...all, [app]: access }) }) },
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(PermissionList(h, {
		apps: apps.map((app) => ({ ...app, access: (model.access[app.id] ?? "ask") as AppAccess })),
		onChange: (app, access) => Message.ChangedAccess({ app, access }),
	})),
})
