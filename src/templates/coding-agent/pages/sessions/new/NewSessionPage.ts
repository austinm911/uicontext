import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html, HtmlKeyboard } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import * as Agent from "../../../../../agent/Agent.ts"
import { Button } from "../../../../../Button.ts"
import { FormField, Select, Textarea } from "../../../../../FormControls.ts"
import { Kbd } from "../../../../../Kbd.ts"
import { sx } from "../../../../../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../../../../../tokens.stylex.ts"
import { frame, PageBar } from "../../../../shared/Frame.ts"
import { repositories } from "../../../domain/Session.ts"
import { CodingAgentRoute, sessionsHref } from "../../../routes.ts"
import { Sessions, SessionsLive } from "../../../services/Sessions.ts"

// `/sessions/new`: give the agent a task in a repository. The runner starts the session and the
// page opens it, where the agent's progress streams in.

export const NewSessionPageMessage = UiSchema.TaggedEnum({
	PickedRepository: { repo: Schema.String },
	DraftedTask: { task: Schema.String },
	PickedSuggestion: { task: Schema.String },
	SubmittedTask: {},
	SucceededStartSession: { id: Schema.String },
	FailedStartSession: { reason: Schema.String },
})

export class StartSession extends Command.Service<StartSession>()("coding-agent/StartSession", {
	args: { repo: Schema.String, task: Schema.String },
	success: NewSessionPageMessage,
}) {
	static readonly layer = this.toLayer(Sessions.useSync((sessions) => (task) =>
		sessions.start(task).pipe(Effect.match({
			onSuccess: ({ id }) => NewSessionPageMessage.SucceededStartSession({ id }),
			onFailure: ({ reason }) => NewSessionPageMessage.FailedStartSession({ reason }),
		}))))
}

const NewSessionPageModel = Schema.Struct({ repo: Schema.String, task: Schema.String, starting: Schema.Boolean, error: Schema.NullOr(Schema.String) })
type NewSessionPageModel = typeof NewSessionPageModel.Type

const suggestions = [
	"Add pagination to the audit log API",
	"Upgrade the date library and fix what breaks",
	"Write tests for the invoice rounding rules",
] as const

const NewSessionAgent = Agent.contract({
	component: "NewSessionPage",
	message: NewSessionPageMessage,
	id: () => "coding-agent-new-session",
	label: () => "New session",
	snapshot: {
		schema: Schema.Struct({ repo: Schema.String, task: Schema.String, starting: Schema.Boolean }),
		from: (model: NewSessionPageModel) => ({ repo: model.repo, task: model.task, starting: model.starting }),
	},
	actions: {
		PickedRepository: { description: `Choose the repository: ${repositories.join(", ")}` },
		DraftedTask: { description: "Write the task for the agent" },
		SubmittedTask: { description: "Start the session" },
	},
})

const styles = stylex.create({
	// the shortcut sits quietly inside the button, after its label
	hint: { marginInlineStart: space.sm, opacity: 0.7 },
	body: { display: "grid", alignContent: "start", gap: space.xl, width: "100%", maxWidth: 680, marginInline: "auto",
		paddingBlock: space.xxl, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	card: { display: "grid", gap: space.xl, padding: space.xl, borderRadius: radius.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line,
		backgroundColor: color.panel, boxShadow: shadow.sm },
	task: { minHeight: 140, fontSize: font.base },
	suggestions: { display: "flex", flexWrap: "wrap", gap: space.sm },
	suggestion: { minHeight: 28, paddingInline: space.md, borderRadius: radius.full, borderWidth: 1, borderStyle: "solid", borderColor: color.line,
		backgroundColor: { default: color.panel, ":hover": color.hover }, color: color.muted, fontFamily: "inherit", fontSize: font.sm, cursor: "pointer",
		transitionProperty: "background-color", transitionDuration: motion.fast, outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
	footer: { display: "flex", justifyContent: "flex-end", gap: space.sm },
	cancel: { display: "inline-flex", alignItems: "center", height: 32, paddingInline: space.md, borderRadius: radius.md, color: color.muted, fontSize: font.sm,
		fontWeight: 500, textDecoration: "none", backgroundColor: { default: "transparent", ":hover": color.hover },
		outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
})

export const NewSessionPageNoDeps = Html.component({
	name: "NewSessionPage",
	model: NewSessionPageModel,
	message: NewSessionPageMessage,
	restore: (model) => ({ ...model, starting: false, error: null }),
}).make({
	init: () => ({ repo: repositories[0], task: "", starting: false, error: null }),
	subscriptions: ($) => [NewSessionAgent($)],
	update: {
		PickedRepository: ($, { repo }) => $.evolve({ repo }),
		DraftedTask: ($, { task }) => $.evolve({ task, error: null }),
		PickedSuggestion: ($, { task }) => $.evolve({ task, error: null }),
		SubmittedTask: ($) => ($.model.starting ? $.model : $.evolve({ starting: true, error: null }).run(StartSession.make({ repo: $.model.repo, task: $.model.task }))),
		SucceededStartSession: ($, { id }) => $.evolve({ starting: false })
			.run(Router.push(CodingAgentRoute, CodingAgentRoute.Session({ params: { id } })).pipe(Command.asNoop)),
		FailedStartSession: ($, { reason }) => $.evolve({ starting: false, error: reason }),
	},
	view: (h, model) => h.div.attrs(sx(frame.page)).children(
		PageBar(h, { trail: [{ label: "Sessions", href: sessionsHref() }, { label: "New session" }] }),
		h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(
			h.div.children(
				h.h1.attrs(sx(frame.title)).children("New session"),
				h.p.attrs(sx(frame.hint)).children("Describe the change. The agent plans it, asks before it runs anything consequential, and opens a pull request for you to review."),
			),
			h.form.attrs({ "aria-label": "New session", ...sx(styles.card) }).on("submit", NewSessionPageMessage.SubmittedTask()).children(
				FormField(h, { id: "new-session-repo", label: "Repository" }, (attrs) => Select(h).attrs(attrs).value(model.repo)
					.on("change", ({ value }) => NewSessionPageMessage.PickedRepository({ repo: value }))
					.children(repositories.map((repo) => h.option.key(repo).attr("value", repo).children(repo)))),
				FormField(h, { id: "new-session-task", label: "Task", ...(model.error === null ? {} : { error: model.error }) }, (attrs) =>
					Textarea(h, { style: styles.task }).attrs({ ...attrs, placeholder: "Make retries reuse the delivery key…", autofocus: "" }).value(model.task)
						.on("input", ({ value }) => NewSessionPageMessage.DraftedTask({ task: value }))
						// ⌘↵ starts it from the task, as the button's hint says
						.on("keydown", HtmlKeyboard.shortcuts([{ key: "Enter", mod: true, whileTyping: true, message: NewSessionPageMessage.SubmittedTask() }]), { preventDefault: true })),
				h.div.attrs({ role: "group", "aria-label": "Suggestions", ...sx(styles.suggestions) }).children(suggestions.map((task) =>
					h.button.key(task).attrs({ type: "button", ...sx(styles.suggestion) }).on("click", NewSessionPageMessage.PickedSuggestion({ task })).children(task))),
				h.div.attrs(sx(styles.footer)).children(
					h.a.attrs({ href: sessionsHref(), ...sx(styles.cancel) }).children("Cancel"),
					Button(h, { tone: "primary", type: "submit" }).attrs({ "aria-keyshortcuts": "Meta+Enter Control+Enter" }).disabled(model.starting)
						.children(model.starting ? "Starting…" : "Start session", !model.starting && Kbd(h, "mod+enter", { size: "sm", style: styles.hint })),
				),
			),
		)),
	),
})

export const NewSessionPage = NewSessionPageNoDeps.pipe(Component.provide(StartSession.layer.pipe(Layer.provide(SessionsLive))))
