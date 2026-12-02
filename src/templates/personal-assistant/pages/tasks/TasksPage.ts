import { Command, Component, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../agent/Agent.ts"
import { Button } from "../../../../Button.ts"
import { Dialog, DialogFooter, DialogHeader } from "../../../../Dialog.ts"
import { FormField, Input } from "../../../../FormControls.ts"
import { Empty, Skeleton } from "../../../../kit/States.ts"
import { sx } from "../../../../Sx.ts"
import { color, font, space } from "../../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../../shared/Frame.ts"
import { Agenda, listStyles } from "../../components/Agenda.ts"
import { DayLayout } from "../../components/Layout.ts"
import { dayOf, TasksTag } from "../../domain/Assistant.ts"
import { ListTasks } from "../../queries/ListTasks.ts"
import { todayHref } from "../../routes.ts"
import { Assistant, AssistantLive } from "../../services/Assistant.ts"

// `/tasks`: the person's tasks. A check shows at once and settles from the service; a new task comes
// from the dialog, or from an agent.

export const TasksPageMessage = UiSchema.TaggedEnum({
	ToggledTask: { id: Schema.String, done: Schema.Boolean },
	ClickedAddTask: {},
	/** an agent adds a task by name */
	RequestedAddTask: { title: Schema.String },
	ClosedDialog: {},
	DraftedTask: { title: Schema.String },
	SubmittedTask: {},
	SucceededAddTask: {},
	FailedAddTask: { reason: Schema.String },
	SettledSetTaskDone: { id: Schema.String },
})
type TasksPageMessage = typeof TasksPageMessage.Type

export class AddTask extends Command.Service<AddTask>()("personal-assistant/AddTask", {
	args: { title: Schema.String },
	success: TasksPageMessage,
	invalidates: () => [TasksTag],
}) {
	static readonly layer = this.toLayer(Assistant.useSync((service) => ({ title }) =>
		service.addTask(title).pipe(Effect.match({
			onSuccess: () => TasksPageMessage.SucceededAddTask(),
			onFailure: ({ reason }) => TasksPageMessage.FailedAddTask({ reason }),
		}))))
}

export class SetTaskDone extends Command.Service<SetTaskDone>()("personal-assistant/SetTaskDone", {
	args: { id: Schema.String, done: Schema.Boolean },
	success: TasksPageMessage,
	mode: "queue",
	invalidates: () => [TasksTag],
}) {
	// a task that's gone settles too: the refetch drops it from the list
	static readonly layer = this.toLayer(Assistant.useSync((service) => ({ id, done }) =>
		service.setTaskDone(id, done).pipe(Effect.match({
			onSuccess: () => TasksPageMessage.SettledSetTaskDone({ id }),
			onFailure: () => TasksPageMessage.SettledSetTaskDone({ id }),
		}))))
}

const styles = stylex.create({
	label: { display: "flex", flexGrow: 1, alignItems: "center", gap: space.md, minWidth: 0, cursor: "pointer" },
	check: { width: 16, height: 16, margin: 0, accentColor: color.accent, flexShrink: 0 },
	task: { flexGrow: 1, minWidth: 0 },
	done: { color: color.muted, textDecoration: "line-through" },
	due: { color: color.muted, fontSize: font.xs, flexShrink: 0 },
	group: { margin: 0, color: color.faint, fontSize: font.xs, fontWeight: 500 },
})

const TasksPageModel = Schema.Struct({
	/** checks not settled yet, by task */
	checked: Schema.Record(Schema.String, Schema.Boolean),
	adding: Schema.Boolean,
	draft: Schema.String,
	error: Schema.NullOr(Schema.String),
})
type TasksPageModel = typeof TasksPageModel.Type

const TasksAgent = Agent.contract({
	component: "TasksPage",
	message: TasksPageMessage,
	id: () => "personal-assistant-tasks",
	label: () => "Tasks",
	snapshot: {
		schema: Schema.Struct({ adding: Schema.Boolean }),
		from: (model: TasksPageModel) => ({ adding: model.adding }),
	},
	actions: {
		RequestedAddTask: { description: "Add a task by its name" },
		ToggledTask: { description: "Check off a task (done: true) or open it again (done: false), by its id" },
	},
})

export const TasksPageNoDeps = Html.component({
	name: "TasksPage",
	props: Schema.Struct({ now: Schema.String }),
	model: TasksPageModel,
	message: TasksPageMessage,
	queries: { tasks: { query: ListTasks, args: () => ({}) } },
	restore: (model) => ({ ...model, checked: {}, adding: false, error: null }),
}).make({
	init: () => ({ checked: {}, adding: false, draft: "", error: null }),
	subscriptions: ($) => [TasksAgent($)],
	update: {
		ToggledTask: ($, { id, done }) => $.evolve({ checked: (all) => ({ ...all, [id]: done }) })
			.run(SetTaskDone.make({ id, done }).pipe(Command.afterRefetch("3 seconds"))),
		SettledSetTaskDone: ($, { id }) => $.evolve({ checked: (all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)) }),
		ClickedAddTask: ($) => $.evolve({ adding: true, draft: "", error: null }),
		RequestedAddTask: ($, { title }) => $.run(AddTask.make({ title }).pipe(Command.afterRefetch("3 seconds"))),
		ClosedDialog: ($) => $.evolve({ adding: false }),
		DraftedTask: ($, { title }) => $.evolve({ draft: title, error: null }),
		SubmittedTask: ($) => !$.model.adding || $.model.draft.trim() === "" ? $.model
			: $.run(AddTask.make({ title: $.model.draft }).pipe(Command.afterRefetch("3 seconds"))),
		SucceededAddTask: ($) => $.evolve({ adding: false, draft: "" }),
		FailedAddTask: ($, { reason }) => $.evolve({ error: reason }),
	},
	view: (h, model) => {
		const result = h.queries.tasks
		const tasks = AsyncResult.getOrElse(result, () => []).map((task) => ({ ...task, done: model.checked[task.id] ?? task.done }))
		const open = tasks.filter((t) => !t.done)
		const done = tasks.filter((t) => t.done)
		const list = (label: string, items: typeof tasks) => items.length > 0 && h.div.key(label).attrs(sx(listStyles.section)).children(
			h.h2.attrs(sx(styles.group)).children(label),
			h.ul.attrs({ "aria-label": label, ...sx(listStyles.items) }).children(items.map((task) =>
				h.li.key(task.id).attrs(sx(listStyles.item)).children(
					h.label.attrs(sx(styles.label)).children(
						h.input.attrs({ type: "checkbox", ...sx(styles.check) }).checked(task.done)
							.on("change", TasksPageMessage.ToggledTask({ id: task.id, done: !task.done })),
						h.span.attrs(sx(listStyles.name, styles.task, task.done && styles.done)).children(task.title),
					),
					h.span.attrs(sx(styles.due)).children(task.due),
				))),
		)
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, {
				trail: [{ label: "Personal", href: todayHref }, { label: "Tasks" }],
				actions: [Button(h, { tone: "primary", size: "sm" }).on("click", TasksPageMessage.ClickedAddTask()).children(TemplateIcon(h, "plus"), "Add task")],
			}),
			DayLayout(h, {
				date: dayOf(h.props.now).date,
				title: "Tasks",
				hint: AsyncResult.isSuccess(result) ? `${open.length} open · ${done.length} done` : undefined,
				main: !AsyncResult.isSuccess(result)
					? Skeleton(h, { label: "Loading tasks", shape: "rows", count: 4 })
					: tasks.length === 0
						? Empty(h, { title: "No tasks yet", hint: "Add one, or ask Lumen to.", actions: [Button(h).on("click", TasksPageMessage.ClickedAddTask()).children("Add task")] })
						: [list("Open", open), list("Done", done)],
				aside: Agenda(h, { key: "agenda" }),
			}),
			Dialog(h, { open: model.adding, label: "Add task", size: "sm", onClose: TasksPageMessage.ClosedDialog(), children: [
				h.form.attrs(sx(frame.modal)).on("submit", TasksPageMessage.SubmittedTask()).children(
					DialogHeader(h, { title: "Add task" }),
					FormField(h, { id: "new-task-title", label: "Task name", ...(model.error === null ? {} : { error: model.error }) }, (attrs) =>
						Input(h).attrs({ ...attrs, required: "", autofocus: "" }).value(model.draft).on("input", ({ value }) => TasksPageMessage.DraftedTask({ title: value }))),
					DialogFooter(h, [Button(h).on("click", TasksPageMessage.ClosedDialog()).children("Cancel"),
						Button(h, { tone: "primary" }).attr("type", "submit").children("Create task")]),
				),
			] }),
		)
	},
})

export const TasksPage = TasksPageNoDeps.pipe(Component.provide(Layer.mergeAll(ListTasks.layer, AddTask.layer, SetTaskDone.layer).pipe(Layer.provide(AssistantLive))))
