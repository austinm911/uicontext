import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import * as Agent from "../../../../agent/Agent.ts"
import { Outcome, pending, refused } from "../../../../domain/Outcome.ts"
import { Composer } from "../../../../kit/Composer.ts"
import { PersonaAvatar } from "../../../../kit/Persona.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, motion, radius, space } from "../../../../tokens.stylex.ts"
import { TemplateIcon } from "../../../shared/Frame.ts"
import { Assistant } from "../../domain/Assistant.ts"
import { homeHref, PersonalAssistantRoute } from "../../routes.ts"
import { Assistants, AssistantsLive } from "../../services/Assistants.ts"

// `/new`: start a task. Pick who takes it, describe the problem the way you'd tell a colleague, and
// send. The task opens at once and the assistant restates the job before it starts.

export const NewTaskPageMessage = UiSchema.TaggedEnum({
	PickedAssistant: { assistant: Schema.String },
	SentComposer: { text: Schema.String, request: Schema.optional(Schema.String) },
	/** an agent starts a task */
	RequestedTask: { assistant: Schema.String, text: Schema.String },
	SucceededCreateTask: { task: Schema.String, request: Schema.String },
	FailedCreateTask: { request: Schema.String, reason: Schema.String },
})

export class CreateTask extends Command.Service<CreateTask>()("personal-assistant/CreateTask", {
	args: { assistant: Schema.String, text: Schema.String, request: Schema.String },
	success: NewTaskPageMessage,
}) {
	static readonly layer = this.toLayer(Assistants.useSync((assistants) => ({ assistant, text, request }) =>
		assistants.create(assistant, text).pipe(Effect.match({
			onSuccess: ({ id }) => NewTaskPageMessage.SucceededCreateTask({ task: id, request }),
			onFailure: ({ reason }) => NewTaskPageMessage.FailedCreateTask({ request, reason }),
		}))))
}

const styles = stylex.create({
	// the frame's full height, so the composer sits in the middle like an empty state
	root: { containerType: "inline-size", display: "flex", flexDirection: "column",
		flexGrow: 1, height: "100%", minWidth: 0, minHeight: 0, backgroundColor: color.panel },
	head: { display: { default: "none", "@container (max-width: 639px)": "flex" }, alignItems: "center", minHeight: 52, paddingInline: space.sm,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	back: { display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: radius.md, color: color.muted },
	body: { display: "flex", flexDirection: "column", justifyContent: "center", gap: space.xl, flexGrow: 1, width: "100%", maxWidth: 640, marginInline: "auto",
		boxSizing: "border-box", padding: space.xl, overflowY: "auto" },
	title: { margin: 0, fontSize: font.xxl, fontWeight: 600, letterSpacing: "-0.02em", textAlign: "center" },
	who: { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: space.sm, margin: 0, padding: 0, borderWidth: 0 },
	legend: { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" },
	chip: {
		position: "relative", display: "inline-flex", alignItems: "center", gap: space.sm, height: { default: 32, "@media (pointer: coarse)": 40 },
		paddingInlineStart: space.sm, paddingInlineEnd: space.lg, borderRadius: radius.full, borderWidth: 1, borderStyle: "solid", borderColor: color.line,
		color: color.muted, fontSize: font.sm, fontWeight: 500, cursor: "pointer",
		outline: { default: "none", ":focus-within": `2px solid ${color.focusRing}` }, outlineOffset: 2,
		transitionProperty: "transform, border-color", transitionDuration: motion.fast, transform: { default: "none", ":active": "scale(0.97)" },
	},
	chipOn: { borderColor: color.fg, color: color.fg, backgroundColor: color.raised },
	radio: { position: "absolute", inset: 0, margin: 0, opacity: 0, cursor: "pointer" },
})

const NewTaskPageProps = Schema.Struct({ assistants: Schema.Array(Assistant), initialAssistant: Schema.optional(Schema.String) })
type NewTaskPageProps = typeof NewTaskPageProps.Type
const NewTaskPageModel = Schema.Struct({ assistant: Schema.NullOr(Schema.String), outcome: Schema.NullOr(Outcome), seq: Schema.Number })
type NewTaskPageModel = typeof NewTaskPageModel.Type

const chosen = (model: NewTaskPageModel, props: NewTaskPageProps) =>
	model.assistant ?? props.initialAssistant ?? props.assistants.find((a) => a.id === "main")?.id ?? props.assistants[0]?.id ?? ""

const NewTaskAgent = Agent.contract({
	component: "NewTaskPage",
	message: NewTaskPageMessage,
	id: () => "personal-assistant-new-task",
	label: () => "New task",
	snapshot: {
		schema: Schema.Struct({ assistant: Schema.String, assistants: Schema.Array(Schema.String) }),
		from: (model: NewTaskPageModel, props: NewTaskPageProps) => ({ assistant: chosen(model, props), assistants: props.assistants.map((a) => a.id) }),
	},
	actions: { RequestedTask: { description: "Start a task: the assistant's id and the problem in plain words", consequential: true } },
})

export const NewTaskPageNoDeps = Html.component({
	name: "NewTaskPage",
	props: NewTaskPageProps,
	model: NewTaskPageModel,
	message: NewTaskPageMessage,
	restore: (model) => ({ ...model, outcome: null }),
}).make({
	init: () => ({ assistant: null, outcome: null, seq: 0 }),
	subscriptions: ($) => [NewTaskAgent($)],
	update: {
		PickedAssistant: ($, { assistant }) => $.evolve({ assistant }),
		SentComposer: ($, { text, request }) => {
			const id = request ?? `task-${$.model.seq + 1}`
			return $.evolve({ outcome: pending(id), seq: (n) => n + 1 }).run(CreateTask.make({ assistant: chosen($.model, $.props), text, request: id }))
		},
		RequestedTask: ($, { assistant, text }) => {
			const id = `task-${$.model.seq + 1}`
			return $.evolve({ assistant, outcome: pending(id), seq: (n) => n + 1 }).run(CreateTask.make({ assistant, text, request: id }))
		},
		SucceededCreateTask: ($, { task }) => $.evolve({ outcome: null })
			.run(Router.push(PersonalAssistantRoute, PersonalAssistantRoute.Task({ params: { task } })).pipe(Command.asNoop)),
		FailedCreateTask: ($, { request, reason }) => $.evolve({ outcome: refused(request, reason) }),
	},
	view: (h, model) => {
		const { assistants } = h.props
		const pick = chosen(model, h.props)
		const name = assistants.find((a) => a.id === pick)?.name ?? "your assistant"
		return h.section.attrs({ "aria-labelledby": "new-task-title", ...sx(styles.root) }).children(
			h.div.attrs(sx(styles.head)).children(h.a.attrs({ href: homeHref, "aria-label": "Assistants", ...sx(styles.back) }).children(TemplateIcon(h, "back", 18))),
			h.div.attrs(sx(styles.body)).children(
				h.h1.attrs({ id: "new-task-title", ...sx(styles.title) }).children("What needs doing?"),
				h.fieldset.attrs(sx(styles.who)).children(
					h.legend.attrs(sx(styles.legend)).children("Who takes it"),
					assistants.map((a) => h.label.key(a.id).attrs(sx(styles.chip, a.id === pick && styles.chipOn)).children(
						h.input.attrs({ type: "radio", name: "new-task-assistant", value: a.id, ...sx(styles.radio) }).checked(a.id === pick)
							.on("change", NewTaskPageMessage.PickedAssistant({ assistant: a.id })),
						PersonaAvatar(h, { persona: a.persona, size: "sm", state: a.id === pick ? "idle" : "done" }),
						a.name,
					)),
				),
				Composer(h, {
					key: "new-task",
					props: {
						label: `Tell ${name} what you need`, placeholder: `Tell ${name} what you need, like “Alder says 4410 is paid but it still shows overdue”`,
						outcome: model.outcome, agentId: "personal-assistant-new-task-composer", attachments: true, autoFocus: true,
					},
					onEmit: {
						Sent: ({ text, request }) => NewTaskPageMessage.SentComposer(request === undefined ? { text } : { text, request }),
						Attached: () => undefined,
						RequestedStop: () => undefined, RequestedSchedule: () => undefined, PickedShortcut: () => undefined, RequestedEditLast: () => undefined, Drafted: () => undefined,
					},
				}),
			),
		)
	},
})

export const NewTaskPage = NewTaskPageNoDeps.pipe(Component.provide(CreateTask.layer.pipe(Layer.provide(AssistantsLive))))
