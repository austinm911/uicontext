import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type FlowPath, FlowStep, ROOT, FlowDiagram } from "../../../../src/FlowDiagram.ts"
import { sx } from "../../../../src/Sx.ts"
import { leadSteps } from "./steps.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({ frame: { inlineSize: "100%", minInlineSize: 0 } })

const Message = UiSchema.TaggedEnum({
	Selected: { id: Schema.String },
	Added: { path: Schema.String, index: Schema.Number },
	AddedPath: { step: Schema.String },
	Moved: { path: Schema.String, from: Schema.Number, to: Schema.Number },
	Duplicated: { step: Schema.String },
	Disabled: { step: Schema.String, disabled: Schema.Boolean },
	Removed: { step: Schema.String },
})

// The app's side: apply each change to one sequence, wherever it is.
const inSequence = (steps: ReadonlyArray<FlowStep>, path: string, change: (s: ReadonlyArray<FlowStep>) => ReadonlyArray<FlowStep>): ReadonlyArray<FlowStep> =>
	path === ROOT
		? change(steps)
		: steps.map((s) => (s.paths === undefined ? s : { ...s, paths: s.paths.map((p): FlowPath => (p.id === path ? { ...p, steps: change(p.steps) } : { ...p, steps: inSequence(p.steps, path, change) })) }))
const onStep = (steps: ReadonlyArray<FlowStep>, id: string, change: (s: FlowStep) => ReadonlyArray<FlowStep>): ReadonlyArray<FlowStep> =>
	steps.flatMap((s) => (s.id === id ? change(s) : [s.paths === undefined ? s : { ...s, paths: s.paths.map((p) => ({ ...p, steps: onStep(p.steps, id, change) })) }]))
const numbered = (steps: ReadonlyArray<FlowStep>, prefix: string): ReadonlyArray<FlowStep> =>
	steps.map((s, i) => ({
		...s,
		number: `${prefix}${i + 1}`,
		...(s.paths === undefined ? {} : { paths: s.paths.map((p, j) => ({ ...p, steps: numbered(p.steps, `${prefix}${i + 1}${s.kind === "loop" ? "" : String.fromCharCode(65 + j)}.`) })) }),
	}))

export const LeadWorkflow = Html.component({
	name: "LeadWorkflow",
	model: Schema.Struct({ steps: Schema.Array(FlowStep), selected: Schema.NullOr(Schema.String), count: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ steps: leadSteps, selected: "contact", count: 0 }),
	update: {
		Selected: ($, { id }) => $.evolve({ selected: id }),
		Added: ($, { path, index }) => {
			const step: FlowStep = { id: `new-${$.model.count}`, kind: "action", title: "Choose an app and event", status: "attention", statusText: "Choose an app" }
			return $.evolve({ steps: inSequence($.model.steps, path, (s) => [...s.slice(0, index), step, ...s.slice(index)]), selected: step.id, count: (n) => n + 1 })
		},
		AddedPath: ($, { step }) =>
			$.evolve({
				steps: onStep($.model.steps, step, (s) => [{ ...s, paths: [...(s.paths ?? []), { id: `path-${$.model.count}`, label: `Path ${String.fromCharCode(65 + (s.paths?.length ?? 0))}`, status: "attention", steps: [] }] }]),
				count: (n) => n + 1,
			}),
		Moved: ($, { path, from, to }) =>
			$.evolve({ steps: inSequence($.model.steps, path, (s) => {
				const next = [...s]
				next.splice(to, 0, ...next.splice(from, 1))
				return next
			}) }),
		Duplicated: ($, { step }) =>
			$.evolve({ steps: onStep($.model.steps, step, (s) => [s, { ...s, id: `${s.id}-copy-${$.model.count}`, title: `${s.title} (copy)`, paths: undefined }]), count: (n) => n + 1 }),
		Disabled: ($, { step, disabled }) => $.evolve({ steps: onStep($.model.steps, step, (s) => [{ ...s, disabled }]) }),
		Removed: ($, { step }) => $.evolve({ steps: onStep($.model.steps, step, () => []), selected: $.model.selected === step ? null : $.model.selected }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			FlowDiagram(h, {
				props: {
					id: "lead-intake",
					agentId: "canvas:lead-demo",
					label: "New lead intake",
					steps: numbered(model.steps, ""),
					selected: model.selected,
					can: ["add", "move", "remove", "duplicate", "disable"],
				},
				onEmit: only({
					RequestedSelect: ({ step }) => Message.Selected({ id: step }),
					RequestedSelectPath: ({ path }) => Message.Selected({ id: path }),
					RequestedAdd: ({ path, index }) => Message.Added({ path, index }),
					RequestedAddPath: ({ step }) => Message.AddedPath({ step }),
					RequestedMove: ({ path, from, to }) => Message.Moved({ path, from, to }),
					RequestedDuplicate: ({ step }) => Message.Duplicated({ step }),
					RequestedDisable: ({ step, disabled }) => Message.Disabled({ step, disabled }),
					RequestedRemove: ({ step }) => Message.Removed({ step }),
				}),
			}),
		),
})

export const example = {
	title: "Paths, a loop and a step turned off",
	description: "Add steps with +, paths with + Path, and use each step's menu to duplicate, turn off, move or delete it. The bar opens the next step that needs setup.",
	stage: "fill",
}
