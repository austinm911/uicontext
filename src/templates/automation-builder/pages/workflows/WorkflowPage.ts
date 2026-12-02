import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import { AssistantMode, AssistantPanel } from "../../../../blocks/AssistantPanel.ts"
import { Button, Toggle } from "../../../../Button.ts"
import { accepted, Outcome } from "../../../../domain/Outcome.ts"
import { ROOT, WorkflowCanvas } from "../../../../kit/Canvas.ts"
import { StepConfigurator } from "../../../../kit/Mapper.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, space } from "../../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../../shared/Frame.ts"
import { WorkflowHeader } from "../../components/WorkflowHeader.ts"
import {
	appOf, appsFor, assistant, AssistantTag, builder, configured, fieldLabel, RunsTag, Step, titleOf, type Workflow, WorkflowsTag,
} from "../../domain/Workflow.ts"
import { GetAssistant } from "../../queries/GetAssistant.ts"
import { GetWorkflow } from "../../queries/GetWorkflow.ts"
import { runRoute, WorkflowRoute } from "../../routes.ts"
import { Workflows, WorkflowsLive } from "../../services/Workflows.ts"

// `/workflows/:id`: the editor. The canvas holds the trigger and its steps (add, move, remove); the
// selected step's setup sits beside it (app, event, the field it maps, a test with sample data), or
// the assistant, whose proposals change the steps when accepted. Every change saves as it's made;
// Test workflow runs it and opens the run.

export const WorkflowPageMessage = UiSchema.TaggedEnum({
	Selected: { step: Schema.String },
	Added: { index: Schema.Number },
	Moved: { from: Schema.Number, to: Schema.Number },
	Removed: { step: Schema.String },
	ChoseApp: { id: Schema.String, app: Schema.String },
	ChoseEvent: { id: Schema.String, event: Schema.String },
	Mapped: { id: Schema.String, value: Schema.String },
	TestedStep: { id: Schema.String },
	ClickedTestWorkflow: {},
	ToggledAssistant: {},
	PickedAssistantMode: { mode: AssistantMode },
	SentAssistant: { text: Schema.String },
	AnsweredAssistant: { answer: Schema.Literals(["accept", "undo", "dismiss"]), changes: Schema.Array(Schema.String), request: Schema.String },
	SucceededSaveSteps: {},
	SucceededTestStep: { step: Schema.String, ok: Schema.Boolean, output: Schema.String },
	SucceededTestWorkflow: { run: Schema.String },
	CompletedAskAssistant: {},
	SucceededAnswerAssistant: { request: Schema.String },
})

export class SaveSteps extends Command.Service<SaveSteps>()("automation-builder/SaveSteps", {
	args: { id: Schema.String, steps: Schema.Array(Step) },
	success: WorkflowPageMessage,
	mode: "queue",
	invalidates: () => [WorkflowsTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id, steps }) =>
		workflows.saveSteps(id, steps).pipe(Effect.orDie, Effect.as(WorkflowPageMessage.SucceededSaveSteps()))))
}

export class TestStep extends Command.Service<TestStep>()("automation-builder/TestStep", {
	args: { id: Schema.String, step: Schema.String, steps: Schema.Array(Step) },
	success: WorkflowPageMessage,
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id, step, steps }) =>
		workflows.saveSteps(id, steps).pipe(Effect.andThen(workflows.testStep(id, step)), Effect.orDie,
			Effect.map(({ ok, output }) => WorkflowPageMessage.SucceededTestStep({ step, ok, output })))))
}

export class TestWorkflow extends Command.Service<TestWorkflow>()("automation-builder/TestWorkflow", {
	args: { id: Schema.String, steps: Schema.Array(Step), at: Schema.String },
	success: WorkflowPageMessage,
	invalidates: () => [RunsTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id, steps, at }) =>
		workflows.saveSteps(id, steps).pipe(Effect.andThen(workflows.test(id, at)), Effect.orDie,
			Effect.map((run) => WorkflowPageMessage.SucceededTestWorkflow({ run: run.id })))))
}

export class AskAssistant extends Command.Service<AskAssistant>()("automation-builder/AskAssistant", {
	args: { id: Schema.String, text: Schema.String, mode: AssistantMode, at: Schema.String },
	success: WorkflowPageMessage,
	invalidates: () => [AssistantTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id, ...ask }) =>
		workflows.ask(id, ask).pipe(Effect.orDie, Effect.as(WorkflowPageMessage.CompletedAskAssistant()))))
}

export class AnswerAssistant extends Command.Service<AnswerAssistant>()("automation-builder/AnswerAssistant", {
	args: { id: Schema.String, answer: Schema.Literals(["accept", "undo", "dismiss"]), changes: Schema.Array(Schema.String), request: Schema.String },
	success: WorkflowPageMessage,
	mode: "queue",
	invalidates: () => [AssistantTag, WorkflowsTag],
}) {
	static readonly layer = this.toLayer(Workflows.useSync((workflows) => ({ id, answer, changes, request }) =>
		workflows.answer(id, answer, changes).pipe(Effect.orDie, Effect.as(WorkflowPageMessage.SucceededAnswerAssistant({ request })))))
}

const stacked = "@container (max-width: 880px)"
const narrow = "@container (max-width: 640px)"
const styles = stylex.create({
	split: { display: "grid", gridTemplateColumns: { default: "minmax(0, 1fr) minmax(18rem, 24rem)", [stacked]: "minmax(0, 1fr)" },
		gridTemplateRows: { default: "minmax(0, 1fr)", [stacked]: "minmax(22rem, auto) auto" }, flexGrow: 1, minWidth: 0, minHeight: 0,
		overflowY: { default: "hidden", [stacked]: "auto" } },
	// the canvas's own dotted board fills the pane, so there's one surface rather than a board on a board
	canvas: { display: "grid", alignItems: "stretch", justifyItems: "stretch", minWidth: 0, minHeight: 0, backgroundColor: color.app, overflow: "auto" },
	inspector: { display: "grid", alignContent: "start", gap: space.md, minWidth: 0, minHeight: 0, overflowY: "auto",
		padding: { default: space.xl, [narrow]: space.lg },
		borderInlineStartWidth: { default: 1, [stacked]: 0 }, borderInlineStartStyle: "solid", borderInlineStartColor: color.line,
		borderBlockStartWidth: { default: 0, [stacked]: 1 }, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
	panelTitle: { color: color.muted, fontSize: font.sm, margin: 0, fontWeight: 500 },
	assistant: { display: "flex", flexDirection: "column", minWidth: 0, minHeight: { default: 0, [stacked]: 520 },
		borderInlineStartWidth: { default: 1, [stacked]: 0 }, borderInlineStartStyle: "solid", borderInlineStartColor: color.line,
		borderBlockStartWidth: { default: 0, [stacked]: 1 }, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
	loading: { padding: space.xl },
	label: { display: { default: "inline", [narrow]: "none" } },
	saved: { display: { default: "inline-flex", [narrow]: "none" } },
})

const WorkflowPageProps = Schema.Struct({ id: Schema.String, now: Schema.String })
type WorkflowPageProps = typeof WorkflowPageProps.Type
const WorkflowPageModel = Schema.Struct({
	selected: Schema.NullOr(Schema.String),
	/** the steps as edited here, saved as they change; null shows the stored steps */
	draft: Schema.NullOr(Schema.Array(Step)),
	nextStep: Schema.Number,
	saving: Schema.Number,
	testing: Schema.Boolean,
	tests: Schema.Record(Schema.String, Schema.String),
	assistant: Schema.Struct({ open: Schema.Boolean, mode: AssistantMode, asking: Schema.Boolean, outcomes: Schema.Array(Outcome) }),
})
type WorkflowPageModel = typeof WorkflowPageModel.Type

const WorkflowPageAgent = Agent.contract({
	component: "WorkflowPage",
	message: WorkflowPageMessage,
	id: (props: WorkflowPageProps) => `workflow:${props.id}`,
	label: (_model: WorkflowPageModel, props) => `Workflow ${props.id}`,
	snapshot: {
		schema: Schema.Struct({ workflow: Schema.String, selected: Schema.NullOr(Schema.String), saving: Schema.Boolean, assistant: Schema.Boolean }),
		from: (model, props) => ({ workflow: props.id, selected: model.selected, saving: model.saving > 0, assistant: model.assistant.open }),
	},
	actions: {
		Selected: { description: "Select a step by its id to set it up" },
		Added: { description: "Add an empty step at a position (1 is right after the trigger)" },
		Mapped: { description: "Set the value a step maps: its form, channel, person or email" },
		TestedStep: { description: "Test one step with sample data" },
		ClickedTestWorkflow: { description: "Run the whole workflow as a test and open the run" },
		ToggledAssistant: { description: "Show or hide the assistant" },
		SentAssistant: { description: "Ask the assistant to change the workflow, or about it" },
	},
})

export const WorkflowPageNoDeps = Html.component({
	name: "WorkflowPage",
	props: WorkflowPageProps,
	model: WorkflowPageModel,
	message: WorkflowPageMessage,
	queries: {
		workflow: { query: GetWorkflow, args: ({ props }) => ({ id: props.id }) },
		assistant: { query: GetAssistant, args: ({ props }) => ({ id: props.id }) },
	},
	restore: (model) => ({ ...model, draft: null, saving: 0, testing: false, assistant: { ...model.assistant, asking: false, outcomes: [] } }),
}).make({
	init: () => ({ selected: null, draft: null, nextStep: 1, saving: 0, testing: false, tests: {},
		assistant: { open: true, mode: "build", asking: false, outcomes: [] } }),
	subscriptions: ($) => [WorkflowPageAgent($)],
	update: ($, message) => {
		const stored: ReadonlyArray<Step> = AsyncResult.isSuccess($.queries.workflow) ? $.queries.workflow.value.steps : []
		const steps = $.model.draft ?? stored
		const { id } = $.props
		/** Changes the steps here, and saves them. */
		const edit = (f: (steps: ReadonlyArray<Step>) => ReadonlyArray<Step>, extra: Partial<WorkflowPageModel> = {}) => {
			const next = f(steps)
			return $.evolve({ ...extra, draft: next, saving: (n) => n + 1 }).run(SaveSteps.make({ id, steps: next }))
		}
		const patch = (step: string, change: Partial<Step>) => edit((all) => all.map((s) => (s.id === step ? { ...s, ...change, tested: false } : s)))
		switch (message._tag) {
			case "Selected": return $.evolve({ selected: message.step })
			case "Added": {
				const step: Step = { id: `step-${$.model.nextStep}`, kind: "action", app: "directory", event: "", mapping: "", tested: false }
				return edit((all) => [...all.slice(0, message.index), step, ...all.slice(message.index)], { selected: step.id, nextStep: $.model.nextStep + 1 })
			}
			case "Moved": return edit((all) => {
				const { from, to } = message
				if (from < 1 || to < 1 || from >= all.length || to >= all.length) return all
				const reordered = [...all]
				reordered.splice(to, 0, ...reordered.splice(from, 1))
				return reordered
			})
			case "Removed": return edit((all) => all.filter((s) => s.id !== message.step || s.kind === "trigger"),
				{ selected: $.model.selected === message.step ? null : $.model.selected })
			case "ChoseApp": return patch(message.id, { app: message.app, event: "", mapping: "" })
			case "ChoseEvent": return patch(message.id, { event: message.event })
			case "Mapped": return patch(message.id, { mapping: message.value })
			case "TestedStep": return $.run(TestStep.make({ id, step: message.id, steps }))
			case "SucceededTestStep": return $.evolve({
				draft: steps.map((s) => (s.id === message.step ? { ...s, tested: message.ok } : s)),
				tests: (t) => ({ ...t, [message.step]: message.output }),
			})
			case "ClickedTestWorkflow": return $.model.testing ? $.model
				: $.evolve({ testing: true }).run(TestWorkflow.make({ id, steps, at: $.props.now }).pipe(Command.afterRefetch("3 seconds")))
			case "SucceededTestWorkflow": return $.evolve({ testing: false }).run(Router.push(WorkflowRoute, runRoute(id, message.run)).pipe(Command.asNoop))
			case "SucceededSaveSteps": return $.evolve({ saving: (n) => Math.max(0, n - 1) })
			case "ToggledAssistant": return $.evolve({ assistant: (a) => ({ ...a, open: !a.open }) })
			case "PickedAssistantMode": return $.evolve({ assistant: (a) => ({ ...a, mode: message.mode }) })
			case "SentAssistant": return $.evolve({ assistant: (a) => ({ ...a, asking: true }) })
				.run(AskAssistant.make({ id, text: message.text, mode: $.model.assistant.mode, at: $.props.now }).pipe(Command.afterRefetch("3 seconds")))
			case "CompletedAskAssistant": return $.evolve({ assistant: (a) => ({ ...a, asking: false }) })
			// the service applies an accepted change to the stored steps; show those once they're back
			case "AnsweredAssistant": return $.run(AnswerAssistant.make({ id, answer: message.answer, changes: message.changes, request: message.request })
				.pipe(Command.afterRefetch("3 seconds")))
			case "SucceededAnswerAssistant": return $.evolve({ draft: null, assistant: (a) => ({ ...a, outcomes: [...a.outcomes.slice(-40), accepted(message.request)] }) })
		}
	},
	view: (h, model) => {
		const result = h.queries.workflow
		const talk = h.queries.assistant
		const home = WorkflowRoute.print(WorkflowRoute.Workflows())
		if (AsyncResult.isFailure(result)) {
			return h.div.attrs(sx(frame.page)).children(
				PageBar(h, { trail: [{ label: "Automations", href: home }, { label: "Not found" }] }),
				Empty(h, { heading: "h2", title: "This workflow doesn’t exist", hint: "It may have been deleted, or the link is mistyped.",
					actions: [h.a.attrs({ href: home }).children("All workflows")] }),
			)
		}
		const workflow: Workflow | undefined = AsyncResult.isSuccess(result) ? result.value : undefined
		const steps = model.draft ?? workflow?.steps ?? []
		const selected = model.selected ?? steps[1]?.id ?? steps[0]?.id ?? null
		const index = steps.findIndex((s) => s.id === selected)
		const active = steps[index]
		const panel = model.assistant
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, {
				trail: [{ label: "Automations", href: home }, { label: workflow?.title ?? "Workflow" }],
				actions: [
					h.span.attrs({ role: "status", ...sx(frame.pill, styles.saved) }).children(model.saving > 0 ? "Saving…" : "Saved"),
					Toggle(h, { pressed: panel.open, size: "sm" }).attrs({ "aria-label": "Assistant" }).on("click", WorkflowPageMessage.ToggledAssistant())
						.children(TemplateIcon(h, "chat"), h.span.attrs(sx(styles.label)).children("Assistant")),
					Button(h, { tone: "primary", size: "sm" }).attrs({ "aria-label": "Test workflow", disabled: model.testing || workflow === undefined ? "" : undefined })
						.on("click", WorkflowPageMessage.ClickedTestWorkflow()).children(TemplateIcon(h, "pulse"), h.span.attrs(sx(styles.label)).children(model.testing ? "Testing…" : "Test workflow")),
				],
			}),
			workflow === undefined
				? h.div.attrs(sx(styles.loading)).children(Skeleton(h, { label: "Loading workflow", shape: "block" }))
				: [
					WorkflowHeader(h, { id: workflow.id, title: workflow.title, description: workflow.description, status: workflow.status, tab: "editor" }),
					h.div.attrs(sx(styles.split)).children(
						h.div.attrs(sx(styles.canvas)).children(WorkflowCanvas(h, { key: "canvas", props: {
							id: workflow.id, agentId: `canvas:${workflow.id}`, label: "Workflow steps", selected: selected ?? "", can: ["add", "move", "remove"], maxSteps: 12,
							steps: steps.map((step, i) => ({ id: step.id, kind: step.kind, number: String(i + 1),
								title: titleOf(step), app: appOf(step)?.label, status: configured(step) ? "ready" : "attention" })),
						}, onEmit: {
							RequestedSelect: (event) => WorkflowPageMessage.Selected(event),
							RequestedAdd: ({ path, index }) => (path === ROOT ? WorkflowPageMessage.Added({ index: Math.max(1, index) }) : undefined),
							RequestedMove: ({ path, from, to }) => (path === ROOT ? WorkflowPageMessage.Moved({ from, to }) : undefined),
							RequestedRemove: (event) => WorkflowPageMessage.Removed(event),
							RequestedEdit: () => undefined,
						} })),
						// the assistant docks where step setup sits; following a change's link selects its step
						panel.open
							? h.div.key("assistant").attrs(sx(styles.assistant)).children(AssistantPanel(h, {
								key: "assistant",
								props: { agentId: `assistant:${workflow.id}`, agent: assistant, me: builder.id, mode: panel.mode, context: workflow.title,
									messages: AsyncResult.isSuccess(talk) ? talk.value.messages : [], changes: AsyncResult.isSuccess(talk) ? talk.value.changes : [],
									outcomes: panel.outcomes, running: panel.asking },
								onEmit: {
									RequestedMode: ({ mode }) => WorkflowPageMessage.PickedAssistantMode({ mode }),
									Sent: ({ text }) => WorkflowPageMessage.SentAssistant({ text }),
									RequestedStop: () => undefined,
									RequestedAccept: ({ change, request }) => WorkflowPageMessage.AnsweredAssistant({ answer: "accept", changes: [change], request }),
									RequestedAcceptAll: ({ changes, request }) => WorkflowPageMessage.AnsweredAssistant({ answer: "accept", changes, request }),
									RequestedDismiss: ({ change, request }) => WorkflowPageMessage.AnsweredAssistant({ answer: "dismiss", changes: [change], request }),
									RequestedUndo: ({ change, request }) => WorkflowPageMessage.AnsweredAssistant({ answer: "undo", changes: [change], request }),
									RequestedOpenTarget: ({ target }) => WorkflowPageMessage.Selected({ step: target }),
								},
							}))
							: h.aside.key("setup").attrs({ "aria-label": "Step setup", ...sx(styles.inspector) }).children(
								h.p.attrs(sx(styles.panelTitle)).children("Step setup"),
								active !== undefined && StepConfigurator(h, { key: active.id, props: {
									id: active.id, agentId: `step:${workflow.id}:${active.id}`, title: `${index + 1}. ${titleOf(active)}`, can: configured(active) ? ["test"] : [],
									app: { value: active.app, options: appsFor(active.kind).map(({ value, label }) => ({ value, label })) },
									event: { value: active.event || null, options: appOf(active)?.events ?? [] },
									fields: active.event === "" ? [] : [{ id: "mapping", label: fieldLabel(active), kind: "text", value: active.mapping, required: true }],
									data: active.kind === "action" ? [{ step: steps[0]?.id ?? "trigger", label: `1. ${steps[0] === undefined ? "Trigger" : titleOf(steps[0])}`,
										fields: [{ path: "email", label: "Email", sample: "iris@morrow.example" }, { path: "work_email", label: "Work email", sample: "iris@morrow.studio" }] }] : [],
									test: active.tested ? { status: "succeeded", output: model.tests[active.id] ?? '{ "sample": true }' } : { note: "Runs with sample data; nothing is sent." },
								}, onEmit: {
									RequestedApp: (event) => WorkflowPageMessage.ChoseApp(event),
									RequestedEvent: (event) => WorkflowPageMessage.ChoseEvent(event),
									RequestedField: ({ id, value }) => WorkflowPageMessage.Mapped({ id, value }),
									RequestedTest: (event) => WorkflowPageMessage.TestedStep(event),
									RequestedAccount: () => undefined,
									RequestedConnect: () => undefined,
								} }),
							),
					),
				],
		)
	},
})

export const WorkflowPage = WorkflowPageNoDeps.pipe(Component.provide(
	Layer.mergeAll(GetWorkflow.layer, GetAssistant.layer, SaveSteps.layer, TestStep.layer, TestWorkflow.layer, AskAssistant.layer, AnswerAssistant.layer)
		.pipe(Layer.provide(WorkflowsLive)),
))
