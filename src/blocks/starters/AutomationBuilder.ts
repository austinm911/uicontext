import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { AssistantMode, AssistantPanel, ProposedChange } from "../AssistantPanel.ts"
import { Button, Toggle } from "../../Button.ts"
import { Outcome } from "../../domain/Outcome.ts"
import { sx } from "../../Sx.ts"
import { ROOT, WorkflowCanvas } from "../../kit/Canvas.ts"
import { StepConfigurator } from "../../kit/Mapper.ts"
import { RunDetail, RunHistory, RunStep, RunSummary } from "../../kit/Runs.ts"
import { ThreadMessage } from "../../kit/Thread.ts"
import { color, font, space } from "../../tokens.stylex.ts"
import { Step, appOf, apps, assistant, assistantGreeting, builder, configured, initialSteps, proposals, seedRuns, seedSteps, titleOf } from "./AutomationBuilder.data.ts"
import { StarterIcon, StarterLink, StarterShell, sampleNow, starter, starterClock } from "./StarterShell.ts"

const View = Schema.Literals(["Editor", "Run history"])
const Message = UiSchema.TaggedEnum({
	Ticked: { now: Schema.String },
	Navigated: { view: View }, Selected: { step: Schema.String }, Added: { index: Schema.Number },
	Moved: { from: Schema.Number, to: Schema.Number }, Removed: { step: Schema.String },
	ChoseApp: { id: Schema.String, app: Schema.String }, ChoseEvent: { id: Schema.String, event: Schema.String },
	Mapped: { id: Schema.String, value: Schema.String }, TestedStep: { id: Schema.String }, TestedWorkflow: {}, OpenedRun: { id: Schema.String },
	ToggledAssistant: {}, PickedAssistantMode: { mode: AssistantMode }, SentAssistant: { text: Schema.String },
	AcceptedChanges: { changes: Schema.Array(Schema.String), request: Schema.String }, UndidChange: { change: Schema.String, request: Schema.String },
	DismissedChange: { change: Schema.String, request: Schema.String },
})

const stacked = "@container (max-width: 880px)"
const styles = stylex.create({
	split: { display: "grid", gridTemplateColumns: { default: "minmax(0, 1fr) minmax(17rem, .58fr)", [stacked]: "minmax(0, 1fr)" }, minWidth: 0, flexGrow: 1 },
	// the canvas's own dotted board fills the pane, so there's one surface rather than a board on a board
	canvas: { display: "grid", alignItems: "stretch", justifyItems: "stretch", minWidth: 0, minHeight: 400, backgroundColor: color.app },
	inspector: { display: "grid", alignContent: "start", gap: space.md, minWidth: 0, padding: space.xl,
		borderInlineStartWidth: { default: 1, [stacked]: 0 }, borderInlineStartStyle: "solid", borderInlineStartColor: color.line,
		borderBlockStartWidth: { default: 0, [stacked]: 1 }, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
	panel: { display: "grid", alignContent: "start", gap: space.md, minWidth: 0, padding: space.xl },
	panelTitle: { color: color.muted, fontSize: font.sm, margin: 0, fontWeight: 500 },
	scroll: { position: "relative", minWidth: 0, overflowX: "clip" },
	assistant: { minWidth: 0, minHeight: 520, maxHeight: 640, borderInlineStartWidth: { default: 1, [stacked]: 0 }, borderInlineStartStyle: "solid", borderInlineStartColor: color.line,
		borderBlockStartWidth: { default: 0, [stacked]: 1 }, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
})

const Assistant = Schema.Struct({ open: Schema.Boolean, mode: AssistantMode, messages: Schema.Array(ThreadMessage),
	changes: Schema.Array(ProposedChange), outcomes: Schema.Array(Outcome) })

/** Sets each change's step to its after (accepted) or its before (undone) mapping. */
const applyChange = (steps: ReadonlyArray<Step>, change: ProposedChange, status: "accepted" | "undone") =>
	change.change._tag !== "Diff" ? steps : steps.map((step) => step.id !== change.target.id ? step
		: { ...step, mapping: change.change._tag === "Diff" ? (status === "accepted" ? change.change.after : change.change.before) : step.mapping, tested: false })

/** The test handlers use local fixtures. Connect them to your runner when you add an execution service. */
export const AutomationBuilder = Html.component({
	name: "AutomationBuilder",
	model: Schema.Struct({
		now: Schema.String,
		view: View, selected: Schema.String, nextStep: Schema.Number, steps: Schema.Array(Step),
		runs: Schema.Array(RunSummary), runSteps: Schema.Record(Schema.String, Schema.Array(RunStep)), selectedRun: Schema.String,
		assistant: Assistant,
	}),
	message: Message,
	restore: false,
}).make({
	init: () => ({ now: sampleNow, view: "Editor", selected: "contact", nextStep: 1, steps: initialSteps, runs: seedRuns, runSteps: seedSteps, selectedRun: "run-seed-2",
		assistant: { open: true, mode: "build", messages: assistantGreeting, changes: proposals, outcomes: [] } }),
	subscriptions: () => [starterClock((now) => Message.Ticked({ now }))],
	update: {
		Ticked: ($, { now }) => $.evolve({ now }),
		Navigated: ($, { view }) => $.evolve({ view }),
		Selected: ($, { step }) => $.evolve({ selected: step }),
		Added: ($, { index }) => {
			const id = `step-${$.model.nextStep}`
			const step: Step = { id, kind: "action", app: "directory", event: "", mapping: "", tested: false }
			return $.evolve({ selected: id, nextStep: (next) => next + 1, steps: (steps) => [...steps.slice(0, index), step, ...steps.slice(index)] })
		},
		Moved: ($, { from, to }) => $.evolve({ steps: (steps) => {
			if (from < 1 || to < 1 || from >= steps.length || to >= steps.length) return steps
			const reordered = [...steps]
			const moved = reordered.splice(from, 1)
			reordered.splice(to, 0, ...moved)
			return reordered
		} }),
		Removed: ($, { step }) => $.evolve({ selected: (selected) => selected === step ? "form" : selected,
			steps: (steps) => steps.filter(({ id, kind }) => id !== step || kind === "trigger") }),
		ChoseApp: ($, { id, app }) => $.evolve({ steps: (steps) => steps.map((step) => step.id === id
			? { ...step, app, event: "", mapping: "", tested: false } : step) }),
		ChoseEvent: ($, { id, event }) => $.evolve({ steps: (steps) => steps.map((step) => step.id === id
			? { ...step, event, tested: false } : step) }),
		Mapped: ($, { id, value }) => $.evolve({ steps: (steps) => steps.map((step) => step.id === id
			? { ...step, mapping: value, tested: false } : step) }),
		TestedStep: ($, { id }) => $.evolve({ steps: (steps) => steps.map((step) => step.id === id ? { ...step, tested: configured(step) } : step) }),
		OpenedRun: ($, { id }) => $.evolve({ selectedRun: id }),
		ToggledAssistant: ($) => $.evolve({ assistant: (a) => ({ ...a, open: !a.open }) }),
		PickedAssistantMode: ($, { mode }) => $.evolve({ assistant: (a) => ({ ...a, mode }) }),
		// the sample answers at once; connect your agent service to reply and propose for real
		SentAssistant: ($, { text }) => $.evolve({ assistant: (a) => ({ ...a, messages: [...a.messages,
			{ id: `ask-${a.messages.length}`, actor: builder, at: $.model.now, body: text },
			{ id: `answer-${a.messages.length}`, actor: assistant, at: $.model.now, body: a.mode === "build"
				? "The two proposals below cover that. Accept them one by one, or all at once."
				: `This workflow has ${$.model.steps.length} steps; ${$.model.steps.filter(configured).length} are ready to run.` }] }) }),
		// apply the change to the steps, then settle the panel's request
		AcceptedChanges: ($, { changes, request }) => {
			const accepted = $.model.assistant.changes.filter((c) => changes.includes(c.id) && c.status === "proposed")
			return $.evolve({
				steps: (steps) => accepted.reduce((all, change) => applyChange(all, change, "accepted"), steps),
				assistant: (a) => ({ ...a, outcomes: [...a.outcomes, { _tag: "Accepted", request }],
					changes: a.changes.map((c) => accepted.includes(c) ? { ...c, status: "accepted" as const } : c) }),
			})
		},
		DismissedChange: ($, { change, request }) => $.evolve({
			assistant: (a) => ({ ...a, outcomes: [...a.outcomes, { _tag: "Accepted", request }],
				changes: a.changes.map((c) => c.id === change && c.status === "proposed" ? { ...c, status: "dismissed" as const } : c) }),
		}),
		UndidChange: ($, { change, request }) => {
			const undone = $.model.assistant.changes.find((c) => c.id === change && c.status === "accepted")
			return undone === undefined ? $.model : $.evolve({
				steps: (steps) => applyChange(steps, undone, "undone"),
				assistant: (a) => ({ ...a, outcomes: [...a.outcomes, { _tag: "Accepted", request }],
					changes: a.changes.map((c) => c.id === change ? { ...c, status: "undone" as const } : c) }),
			})
		},
		TestedWorkflow: ($) => {
			const id = `run-${$.model.runs.length + 1}`
			const incomplete = $.model.steps.findIndex((step) => !configured(step))
			const run: RunSummary = { id, title: "New lead intake", status: incomplete === -1 ? "succeeded" : "failed", trigger: "Test",
				startedAt: $.model.now, can: [], reason: incomplete === -1 ? undefined : "Finish configuring the highlighted step." }
			const steps = $.model.steps.map((step, index): RunStep => ({ id: step.id, title: titleOf(step),
				status: incomplete === -1 || index < incomplete ? "succeeded" : index === incomplete ? "failed" : "skipped",
				output: incomplete === -1 || index < incomplete ? JSON.stringify({ sample: true, value: step.mapping }, null, 2) : undefined,
			}))
			return $.evolve({ runs: (runs) => [run, ...runs], selectedRun: id, runSteps: (runSteps) => ({ ...runSteps, [id]: steps }), view: "Run history" })
		},
	},
	view: (h, { view, steps, selected, runs, runSteps, selectedRun, assistant: panel }) => {
		const index = steps.findIndex(({ id }) => id === selected)
		const active = steps[index]
		const opened = runs.find(({ id }) => id === selectedRun)
		const actions = active?.kind === "trigger" ? apps.filter(({ value }) => value === "forms") : apps.filter(({ value }) => value !== "forms")
		return StarterShell(h, {
			name: "Relay", breadcrumb: "Automations", current: view, tone: "violet",
			nav: View.literals.map((value) => StarterLink(h, { id: value, label: value, icon: value === "Editor" ? "flow" : "clock", active: view === value,
				select: Message.Navigated({ view: value }), count: value === "Run history" ? runs.length : undefined })),
			actions: [h.span.attrs(sx(starter.pill)).children("Draft"),
				Toggle(h, { pressed: panel.open, size: "sm" }).on("click", Message.ToggledAssistant()).children(StarterIcon(h, "chat"), "Assistant"),
				Button(h, { tone: "primary", size: "sm" })
				.on("click", Message.TestedWorkflow()).children(StarterIcon(h, "pulse"), "Test workflow")],
			children: [
				h.div.attrs(sx(starter.heading)).children(h.div.children(h.h2.attrs(sx(starter.title)).children("New lead intake"),
					h.p.attrs(sx(starter.hint)).children("Capture inquiries and notify the sales team.")),
					h.span.attrs(sx(starter.hint)).children(view === "Editor" ? `${steps.length} steps` : `${runs.length} test runs`)),
				h.div.attrs(sx(styles.split)).children(view === "Editor" ? [
					h.div.attrs(sx(styles.canvas)).children(WorkflowCanvas(h, { key: "canvas", props: {
						id: "intake", label: "Workflow steps", selected, can: ["add", "move", "remove"], maxSteps: 12,
						steps: steps.map((step, index) => ({ id: step.id, kind: step.kind, number: String(index + 1),
							title: titleOf(step), app: appOf(step)?.label, status: configured(step) ? "ready" : "attention" })),
					}, onEmit: {
						RequestedSelect: (event) => Message.Selected(event),
						RequestedAdd: ({ path, index }) => path === ROOT ? Message.Added({ index: Math.max(1, index) }) : undefined,
						RequestedMove: ({ path, from, to }) => path === ROOT ? Message.Moved({ from, to }) : undefined,
						RequestedRemove: (event) => Message.Removed(event),
						RequestedEdit: () => undefined,
					} })),
					// the assistant docks where step setup sits; following a change's link selects its step
					panel.open && h.div.key("assistant").attrs(sx(styles.assistant)).children(AssistantPanel(h, {
						key: "assistant",
						props: { agent: assistant, me: builder.id, mode: panel.mode, messages: panel.messages, changes: panel.changes,
							outcomes: panel.outcomes, context: "New lead intake" },
						onEmit: {
							RequestedMode: ({ mode }) => Message.PickedAssistantMode({ mode }),
							Sent: ({ text }) => Message.SentAssistant({ text }),
							RequestedStop: () => undefined,
							RequestedAccept: ({ change, request }) => Message.AcceptedChanges({ changes: [change], request }),
							RequestedAcceptAll: ({ changes, request }) => Message.AcceptedChanges({ changes, request }),
							RequestedDismiss: ({ change, request }) => Message.DismissedChange({ change, request }),
							RequestedUndo: ({ change, request }) => Message.UndidChange({ change, request }),
							RequestedOpenTarget: ({ target }) => Message.Selected({ step: target }),
						},
					})),
					!panel.open && h.aside.key("setup").attrs({ "aria-label": "Step setup", ...sx(styles.inspector) }).children(h.p.attrs(sx(styles.panelTitle)).children("Step setup"),
						active !== undefined && StepConfigurator(h, { key: active.id, props: {
							id: active.id, title: `${index + 1}. ${titleOf(active)}`, can: configured(active) ? ["test"] : [],
							app: { value: active.app, options: actions.map(({ value, label }) => ({ value, label })) },
							event: { value: active.event || null, options: appOf(active)?.events ?? [] },
							fields: active.event === "" ? [] : [{ id: "mapping", label: active.kind === "trigger" ? "Form" : active.app === "chat" ? "Channel" : "Email",
								kind: "text", value: active.mapping, required: true }],
							data: active.kind === "action" ? [{ step: "form", label: "1. New form submission", fields: [{ path: "email", label: "Email", sample: "iris@morrow.example" }] }] : [],
							test: active.tested ? { status: "succeeded", output: '{ "sample": true }' } : { note: "Uses sample data in this starter." },
						}, onEmit: {
							RequestedApp: (event) => Message.ChoseApp(event), RequestedEvent: (event) => Message.ChoseEvent(event),
							RequestedField: ({ id, value }) => Message.Mapped({ id, value }), RequestedTest: (event) => Message.TestedStep(event),
							RequestedAccount: () => undefined, RequestedConnect: () => undefined,
						} })),
				] : [
					h.div.attrs(sx(styles.panel)).children(h.div.attrs(sx(styles.scroll)).children(RunHistory(h, { props: { label: "Test runs", runs, selected: selectedRun,
						status: "ready", timeZone: "UTC", hideColumns: ["trigger", "cost", "duration"] }, onEmit: {
						RequestedOpen: (event) => Message.OpenedRun(event), RequestedReplay: () => undefined,
						RequestedDelete: () => undefined, RequestedStop: () => undefined,
					} }))),
					h.aside.attrs(sx(styles.inspector)).children(opened !== undefined && RunDetail(h, { key: opened.id,
						props: { run: opened, steps: runSteps[opened.id] ?? [], timeZone: "UTC" } })),
				]),
			],
		})
	},
})
