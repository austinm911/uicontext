import { Command, Component, Router, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import * as Agent from "../../../agent/Agent.ts"
import { accepted, Outcome, pending, refused } from "../../../domain/Outcome.ts"
import { buttonStyle } from "../../../Button.ts"
import { SidebarButton } from "../../../kit/AppShell.ts"
import { Composer } from "../../../kit/Composer.ts"
import { ModePicker } from "../../../kit/ModePicker.ts"
import { CommandCards, PluginMenu } from "../../../kit/PluginMenu.ts"
import { sx } from "../../../Sx.ts"
import { color, font, space } from "../../../tokens.stylex.ts"
import { TemplateIcon } from "../../shared/Frame.ts"
import { App, agentName, me, Plugin, WorkMode } from "../domain/Work.ts"
import { scheduledHref, WorkRoute } from "../routes.ts"
import { Work, WorkLive } from "../services/Work.ts"
import { iconStroke } from "../../../IconStroke.ts"

// `/`: what you're working on today. A greeting, the plugins' commands as cards, and the composer:
// describe the outcome you want, pick Work (it does it in your apps) or Ask (it only answers), tick
// apps in or out from the + menu, and Start. The task opens as it starts.

export const modes = [
	{ id: "work", label: "Work", description: "Does the task in your apps and hands back a file" },
	{ id: "ask", label: "Ask", description: "Answers from what it can read; changes nothing" },
] as const

export const HomePageMessage = UiSchema.TaggedEnum({
	SentComposer: { text: Schema.String, request: Schema.optional(Schema.String), command: Schema.optional(Schema.String) },
	/** an agent starts a task, as the person would */
	RequestedStart: { text: Schema.String, mode: Schema.optional(WorkMode) },
	SucceededStartTask: { request: Schema.String, task: Schema.String },
	FailedStartTask: { request: Schema.String, reason: Schema.String },
	PickedCommand: { plugin: Schema.String, command: Schema.String },
	ToggledConnector: { app: Schema.String, included: Schema.Boolean },
	PickedMode: { mode: Schema.String },
})
type HomePageMessage = typeof HomePageMessage.Type

export class StartTask extends Command.Service<StartTask>()("work/StartTask", {
	args: { text: Schema.String, mode: WorkMode, without: Schema.Array(Schema.String), request: Schema.String },
	success: HomePageMessage,
}) {
	static readonly layer = this.toLayer(Work.useSync((work) => ({ text, mode, without, request }) =>
		work.start(text, { mode, without }).pipe(Effect.match({
			onSuccess: (task) => HomePageMessage.SucceededStartTask({ request, task: task.id }),
			onFailure: ({ reason }) => HomePageMessage.FailedStartTask({ request, reason }),
		}))))
}

const HomePageProps = Schema.Struct({
	apps: Schema.Array(App),
	plugins: Schema.Array(Plugin),
	sidebarId: Schema.String,
	/** "Good morning": from the app's clock */
	greeting: Schema.String,
})
type HomePageProps = typeof HomePageProps.Type

const HomePageModel = Schema.Struct({
	mode: WorkMode,
	/** apps ticked out of the next task */
	without: Schema.Array(Schema.String),
	/** the composer's starting text: a command's prompt */
	draft: Schema.String,
	/** bumps when a command fills the composer, so it starts again with that text */
	fill: Schema.Number,
	start: Schema.NullOr(Outcome),
	seq: Schema.Number,
})
type HomePageModel = typeof HomePageModel.Type

const HomeAgent = Agent.contract({
	component: "HomePage",
	message: HomePageMessage,
	id: () => "work-home",
	label: () => "New task",
	snapshot: {
		schema: Schema.Struct({ mode: Schema.String, without: Schema.Array(Schema.String) }),
		from: (model: HomePageModel) => ({ mode: model.mode, without: model.without }),
	},
	actions: {
		RequestedStart: { description: "Start a task: describe the outcome in plain words; mode is work (does it) or ask (only answers)" },
		PickedCommand: { description: "Fill the composer with a plugin's command, by plugin id and command name" },
		PickedMode: { description: "Pick the mode: work or ask" },
	},
})

const styles = stylex.create({
	root: { containerType: "inline-size", display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0, minHeight: 0, height: "100%", backgroundColor: color.panel },
	// on a phone, a header: the sidebar's button, the page's name and Scheduled; a wide pane shows none of it
	head: { display: "flex", alignItems: "center", gap: space.md, minHeight: 52, paddingInline: space.sm, flexShrink: 0 },
	headName: { display: { default: "none", "@container (max-width: 640px)": "block" }, flexGrow: 1, minWidth: 0, margin: 0, fontSize: font.base, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	headAction: { display: { default: "none", "@container (max-width: 640px)": "inline-flex" } },
	scroll: { flexGrow: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" },
	center: { display: "flex", flexDirection: "column", gap: space.xxl, boxSizing: "border-box", width: "100%", maxWidth: 760, marginInline: "auto",
		paddingInline: { default: space.xxl, "@container (max-width: 640px)": space.lg }, paddingTop: { default: "12svh", "@container (max-width: 640px)": space.xl }, paddingBottom: space.xxl },
	mark: { display: "grid", width: 36, height: 36, color: color.agent },
	heading: { display: "flex", flexDirection: "column", gap: space.md },
	greeting: { margin: 0, color: color.muted, fontSize: font.base },
	title: { margin: 0, fontFamily: "ui-serif, Georgia, \"Times New Roman\", serif", fontSize: { default: 34, "@container (max-width: 640px)": 26 }, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.15, textWrap: "balance" },
	label: { margin: 0, marginBottom: space.md, color: color.faint, fontSize: font.xs, fontWeight: 500 },
	tools: { display: "flex", alignItems: "center", gap: space.xxs },
})

const Spark = <M>(h: Html.H<M>) =>
	h.svg.attrs({ viewBox: "0 0 24 24", width: "36", height: "36", fill: "none", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "aria-hidden": "true", ...sx(iconStroke.w160) })
		.children(h.path.attr("d", "M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"))

const startText = (text: string, command: string | undefined, plugins: ReadonlyArray<Plugin>) => {
	if (command === undefined) return text
	const rest = text.replace(new RegExp(`^/${command}\\s*`, "u"), "").trim()
	if (rest !== "") return rest
	return plugins.flatMap((p) => p.commands).find((c) => c.name === command)?.prompt ?? text
}

const begin = ($: { readonly model: HomePageModel; readonly props: HomePageProps }, text: string, mode: WorkMode, request?: string) => {
	const id = request ?? `start-${$.model.seq + 1}`
	return { id, run: StartTask.make({ text, mode, without: [...$.model.without], request: id }) }
}

export const HomePageNoDeps = Html.component({
	name: "HomePage",
	props: HomePageProps,
	model: HomePageModel,
	message: HomePageMessage,
	restore: (model) => ({ ...model, start: null }),
}).make({
	init: () => ({ mode: "work", without: [], draft: "", fill: 0, start: null, seq: 0 }),
	subscriptions: ($) => [HomeAgent($)],
	update: {
		SentComposer: ($, { text, request, command }) => {
			const { id, run } = begin($, startText(text, command, $.props.plugins), $.model.mode, request)
			return $.evolve({ start: pending(id), seq: (n) => n + 1 }).run(run)
		},
		RequestedStart: ($, { text, mode }) => {
			const { id, run } = begin($, text, mode ?? $.model.mode)
			return $.evolve({ start: pending(id), seq: (n) => n + 1 }).run(run)
		},
		SucceededStartTask: ($, { request, task }) =>
			$.evolve({ start: accepted(request), draft: "" }).run(Router.push(WorkRoute, WorkRoute.Task({ params: { task } })).pipe(Command.asNoop)),
		FailedStartTask: ($, { request, reason }) => $.evolve({ start: refused(request, reason) }),
		PickedCommand: ($, { plugin, command }) => {
			const found = $.props.plugins.find((p) => p.id === plugin)?.commands.find((c) => c.name === command)
			return found === undefined ? $.model : $.evolve({ draft: found.prompt, fill: (n) => n + 1, start: null })
		},
		ToggledConnector: ($, { app, included }) => $.evolve({ without: (all) => (included ? all.filter((a) => a !== app) : [...all.filter((a) => a !== app), app]) }),
		PickedMode: ($, { mode }) => (Schema.is(WorkMode)(mode) ? $.evolve({ mode }) : $.model),
	},
	view: (h, model) => {
		const { apps, plugins } = h.props
		const commands = plugins.flatMap((p) => p.commands.map((c) => ({ ...c, plugin: p.id, pluginName: p.name })))
		return h.div.attrs(sx(styles.root)).children(
			h.header.attrs(sx(styles.head)).children(
				SidebarButton(h, { sidebarId: h.props.sidebarId, label: "Show tasks" }),
				h.p.attrs(sx(styles.headName)).children("New task"),
				h.a.attrs({ href: scheduledHref, ...sx(...buttonStyle({ size: "sm" }), styles.headAction) }).children(TemplateIcon(h, "clock", 14), "Scheduled"),
			),
			h.div.attrs(sx(styles.scroll)).children(h.div.attrs(sx(styles.center)).children(
				h.div.attrs(sx(styles.heading)).children(
					h.span.attrs(sx(styles.mark)).children(Spark(h)),
					h.p.attrs(sx(styles.greeting)).children(`${h.props.greeting}, ${me.name.split(" ")[0]}`),
					h.h1.attrs(sx(styles.title)).children("What are you working on today?"),
				),
				Composer(h, {
					key: `start-${model.fill}`,
					props: {
						label: `Tell ${agentName} what you want done`, placeholder: "Describe the outcome you want. / for commands",
						autoFocus: true, outcome: model.start, attachments: true, initialDraft: model.draft,
						commands: commands.map((c) => ({ name: c.name, description: c.description })), agentId: "work-start",
					},
					slots: {
						tools: h.span.attrs(sx(styles.tools)).children(
							PluginMenu(h, {
								key: "plugins",
								plugins, connectors: apps.map((a) => ({ id: a.id, name: a.name, included: a.connected && !model.without.includes(a.id), ...(a.connected ? {} : { disconnected: true }) })),
								onCommand: (plugin, command) => HomePageMessage.PickedCommand({ plugin, command }),
								onConnector: (app, included) => HomePageMessage.ToggledConnector({ app, included }),
							}),
							ModePicker(h, { key: "mode", modes, value: model.mode, onPick: (mode) => HomePageMessage.PickedMode({ mode }) }),
						),
					},
					onEmit: {
						Sent: ({ text, request, command }) => HomePageMessage.SentComposer({ text, ...(request === undefined ? {} : { request }), ...(command === undefined ? {} : { command }) }),
						Attached: () => undefined, RequestedStop: () => undefined, RequestedEditLast: () => undefined, RequestedSchedule: () => undefined, PickedShortcut: () => undefined, Drafted: () => undefined,
					},
				}),
				h.section.attrs({ "aria-labelledby": "work-commands" }).children(
					h.h2.attrs({ id: "work-commands", ...sx(styles.label) }).children("Start from a command"),
					CommandCards(h, { commands: commands.slice(0, 6), onPick: (plugin, command) => HomePageMessage.PickedCommand({ plugin, command }) }),
				),
			)),
		)
	},
})

export const HomePage = HomePageNoDeps.pipe(Component.provide(StartTask.layer.pipe(Layer.provide(WorkLive))))
