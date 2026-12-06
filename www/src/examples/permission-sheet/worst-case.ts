import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type AppAccess, type AppPermission, type RequestedApp, PermissionList, PermissionRequest } from "../../../../src/PermissionSheet.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-case.ts"

export const example = {
	title: "Worst case",
	description: "Long app names and descriptions, an unbroken address, Japanese and Arabic, one with no description, 40 apps; a request for eight apps from an agent with a long name, and its receipt.",
}

const Access = Schema.Literals(["always", "ask", "never"])
const Message = UiSchema.TaggedEnum({ ChangedAccess: { app: Schema.String, access: Access }, Answered: { allow: Schema.Boolean } })

const apps: ReadonlyArray<Omit<AppPermission, "access">> = [
	{ id: "long", name: "Northwind Industries Holdings customer escalations", mark: { letter: "N", tone: "orange" }, description: `${longTitle}. Read, draft and send as ${longEmail}` },
	{ id: "de", name: germanLabel, mark: { letter: "B", tone: "indigo" }, description: "Liest und ändert Benachrichtigungseinstellungen für alle Arbeitsbereiche" },
	{ id: "ja", name: "カレンダー", mark: { letter: "カ", tone: "green" }, description: "予定を読み取り、作成します" },
	{ id: "ar", name: "البريد", mark: { letter: "ب", tone: "red" }, description: "قراءة الرسائل وإرسالها" },
	{ id: "x", name: "X", mark: { letter: "X", tone: "gray" } },
	{ id: "off", name: "Customer relationship management (sandbox)", mark: { letter: "C", tone: "yellow" }, description: "Read accounts and deals", disconnected: true },
	...Array.from({ length: 34 }, (_, i): Omit<AppPermission, "access"> => ({ id: `app-${i}`, name: `App ${i + 1}`, mark: { letter: "A", tone: "blue" }, description: "Read and edit records" })),
]

const requested: ReadonlyArray<RequestedApp> = [
	{ id: "long", name: "Northwind Industries Holdings customer escalations", mark: { letter: "N", tone: "orange" }, scope: "full", warning: `Can send email as ${longEmail} to anyone, including people outside Acme` },
	{ id: "ja", name: "カレンダー", mark: { letter: "カ", tone: "green" }, scope: "view" },
	{ id: "ar", name: "البريد", mark: { letter: "ب", tone: "red" }, scope: "full", warning: "يمكنه الإرسال باسمك" },
	...Array.from({ length: 5 }, (_, i): RequestedApp => ({ id: `app-${i}`, name: `App ${i + 1}`, mark: { letter: "A", tone: "blue" }, scope: "view" })),
]

const agent = "Relay Customer Escalations Assistant 🤖"

const styles = stylex.create({ frame: { display: "grid", gap: space.xl, width: "min(100%, 40rem)" } })

export const PermissionSheetWorstCase = Html.component({
	name: "PermissionSheetWorstCase",
	model: Schema.Struct({ access: Schema.Record(Schema.String, Access), state: Schema.Literals(["pending", "allowed", "denied"]) }),
	message: Message,
}).make({
	init: () => ({ access: { long: "always", de: "never" }, state: "pending" as const }),
	update: {
		ChangedAccess: ($, { app, access }) => $.evolve({ access: (all) => ({ ...all, [app]: access }) }),
		Answered: ($, { allow }) => $.evolve({ state: allow ? "allowed" : "denied" }),
	},
	view: (h, model) => h.div.attrs(sx(styles.frame)).children(
		PermissionList(h, {
			apps: apps.map((app) => ({ ...app, access: (model.access[app.id] ?? "ask") as AppAccess })),
			onChange: (app, access) => Message.ChangedAccess({ app, access }),
		}),
		PermissionRequest(h, {
			agent, apps: requested, state: model.state,
			note: `${longTitle}. You’ll be asked again next task.`,
			onAllow: Message.Answered({ allow: true }),
			onDeny: Message.Answered({ allow: false }),
		}),
		PermissionRequest(h, { agent, apps: requested, state: "allowed", onAllow: Message.Answered({ allow: true }), onDeny: Message.Answered({ allow: false }) }),
	),
})
