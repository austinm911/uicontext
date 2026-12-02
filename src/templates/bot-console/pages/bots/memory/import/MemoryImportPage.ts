import { Command, Component, UiSchema } from "@effect/ui"
import { Html, HtmlFiles } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import * as Agent from "../../../../../../agent/Agent.ts"
import { Button, buttonStyle } from "../../../../../../Button.ts"
import { Textarea } from "../../../../../../FormControls.ts"
import { sx } from "../../../../../../Sx.ts"
import { color, font, radius, space } from "../../../../../../tokens.stylex.ts"
import { frame, PageBar, TemplateIcon } from "../../../../../shared/Frame.ts"
import { Bot, ImportCandidate, MemoryTag, parseMemories, sampleExport } from "../../../../domain/Bot.ts"
import { ListMemory } from "../../../../queries/ListMemory.ts"
import { botHref } from "../../../../routes.ts"
import { Bots, BotsLive } from "../../../../services/Bots.ts"

// `/bots/:bot/memory/import`: bring memories in from elsewhere: another assistant's export, notes,
// a list. Three steps: paste the text or choose a file; review what was found (one memory per line,
// repeats and what the bot already knows left out) and untick any to skip; import. Parsing is a
// pure function in the domain (`parseMemories`), so a backend that parses on the server can replace
// it without touching this page.

export const MemoryImportPageMessage = UiSchema.TaggedEnum({
	UpdatedText: { text: Schema.String },
	ClickedLoadSample: {},
	ChoseFiles: { files: Schema.Array(Schema.instanceOf(File)) },
	CompletedReadExport: { name: Schema.String, text: Schema.String },
	FailedReadExport: { name: Schema.String },
	ClickedReview: {},
	ToggledCandidate: { id: Schema.String, on: Schema.Boolean },
	ClickedBack: {},
	ClickedImport: {},
	/** an agent's shortcut: parse `text` and import every new memory in it */
	RequestedImport: { text: Schema.String },
	SucceededImportMemories: { count: Schema.Number },
	FailedImportMemories: { reason: Schema.String },
})
type MemoryImportPageMessage = typeof MemoryImportPageMessage.Type

export const ReadExport = Command.make("bot-console/ReadExport", { args: { file: Schema.instanceOf(File) }, mode: "switch" }, ({ file }) =>
	HtmlFiles.readAsText(file).pipe(Effect.match({
		onSuccess: (text) => MemoryImportPageMessage.CompletedReadExport({ name: file.name, text }),
		onFailure: () => MemoryImportPageMessage.FailedReadExport({ name: file.name }),
	})))

export class ImportMemories extends Command.Service<ImportMemories>()("bot-console/ImportMemories", {
	args: { bot: Schema.String, texts: Schema.Array(Schema.String) },
	success: MemoryImportPageMessage,
	invalidates: () => [MemoryTag],
}) {
	static readonly layer = this.toLayer(Bots.useSync((bots) => ({ bot, texts }) =>
		bots.importMemories(bot, texts).pipe(Effect.match({
			onSuccess: (count) => MemoryImportPageMessage.SucceededImportMemories({ count }),
			onFailure: () => MemoryImportPageMessage.FailedImportMemories({ reason: "This bot no longer exists." }),
		}))))
}

const styles = stylex.create({
	body: { display: "flex", flexDirection: "column", gap: space.xl, width: "100%", maxWidth: 720, marginInline: "auto", boxSizing: "border-box",
		paddingBlock: space.xl, paddingInline: { default: space.xl, "@container (max-width: 640px)": space.lg } },
	steps: { display: "flex", gap: space.lg, margin: 0, padding: 0, listStyle: "none", fontSize: font.sm, color: color.faint, flexWrap: "wrap" },
	stepOn: { color: color.fg, fontWeight: 500 },
	stepDone: { color: color.muted },
	num: { display: "inline-grid", placeItems: "center", width: 20, height: 20, marginInlineEnd: space.sm, borderRadius: radius.full,
		fontSize: font.xs, borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	title: { margin: 0, fontSize: font.xl, fontWeight: 600, letterSpacing: "-0.01em", color: color.fg },
	lead: { margin: 0, color: color.muted, fontSize: font.sm, lineHeight: 1.55 },
	card: { display: "flex", flexDirection: "column", gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderStyle: "solid",
		borderColor: color.line, backgroundColor: color.panel },
	area: { minHeight: 200, fontFamily: font.mono, fontSize: font.sm, lineHeight: 1.6 },
	row: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: space.sm },
	group: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm },
	file: { position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" },
	fileLabel: { position: "relative", cursor: "pointer" },
	note: { margin: 0, color: color.muted, fontSize: font.xs },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
	list: { display: "flex", flexDirection: "column", margin: 0, padding: 0, listStyle: "none" },
	item: { display: "flex", alignItems: "flex-start", gap: space.md, paddingBlock: space.md,
		borderBottomWidth: { default: 1, ":last-child": 0 }, borderBottomStyle: "solid", borderBottomColor: color.line, fontSize: font.base, lineHeight: 1.5, cursor: "pointer" },
	check: { marginTop: 4, accentColor: color.accent, width: 16, height: 16, flexShrink: 0 },
	skipped: { color: color.faint },
	tag: { marginInlineStart: "auto", flexShrink: 0, fontSize: font.xs, color: color.faint, whiteSpace: "nowrap" },
	done: { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: space.md },
	link: { textDecoration: "none" },
})

const Step = Schema.Literals(["paste", "review", "done"])
const MemoryImportPageModel = Schema.Struct({
	step: Step,
	text: Schema.String,
	file: Schema.NullOr(Schema.String),
	candidates: Schema.Array(ImportCandidate),
	excluded: Schema.Array(Schema.String),
	importing: Schema.Boolean,
	imported: Schema.Number,
	error: Schema.NullOr(Schema.String),
})
type MemoryImportPageModel = typeof MemoryImportPageModel.Type
const MemoryImportPageProps = Schema.Struct({ bot: Bot })
type MemoryImportPageProps = typeof MemoryImportPageProps.Type

const chosen = (model: MemoryImportPageModel) => model.candidates.filter((c) => !c.duplicate && !model.excluded.includes(c.id))

const ImportAgent = Agent.contract({
	component: "MemoryImport",
	message: MemoryImportPageMessage,
	id: (props: MemoryImportPageProps) => `bot-console-import:${props.bot.id}`,
	label: (_model: MemoryImportPageModel, props: MemoryImportPageProps) => `Import memories into ${props.bot.name}`,
	snapshot: {
		schema: Schema.Struct({ step: Schema.String, found: Schema.Number, chosen: Schema.Number }),
		from: (model) => ({ step: model.step, found: model.candidates.length, chosen: chosen(model).length }),
	},
	actions: {
		RequestedImport: { description: "Import memories from text: one memory per line; repeats and known memories are skipped" },
		UpdatedText: { description: "Replace the pasted text" },
		ClickedReview: { description: "Find the memories in the pasted text", enabled: (model) => model.step === "paste" && model.text.trim() !== "" },
		ToggledCandidate: { description: "Include or skip one found memory", enabled: (model) => model.step === "review" },
		ClickedImport: { description: "Import the chosen memories", enabled: (model) => model.step === "review" && chosen(model).length > 0 && !model.importing },
	},
})

export const MemoryImportPageNoDeps = Html.component({
	name: "MemoryImportPage",
	props: MemoryImportPageProps,
	model: MemoryImportPageModel,
	message: MemoryImportPageMessage,
	queries: { memory: { query: ListMemory, args: ({ props }) => ({ bot: props.bot.id }) } },
	restore: (model) => ({ ...model, importing: false }),
}).make({
	init: () => ({ step: "paste", text: "", file: null, candidates: [], excluded: [], importing: false, imported: 0, error: null }),
	subscriptions: ($) => [ImportAgent($)],
	update: {
		UpdatedText: ($, { text }) => $.evolve({ text, error: null }),
		ClickedLoadSample: ($) => $.evolve({ text: sampleExport, file: null, error: null }),
		ChoseFiles: ($, { files: [file] }) => (file === undefined ? $.model : $.evolve({ error: null }).run(ReadExport.make({ file }))),
		CompletedReadExport: ($, { name, text }) => $.evolve({ text, file: name }),
		FailedReadExport: ($, { name }) => $.evolve({ error: `Couldn't read ${name}. Try a plain text or Markdown file.` }),
		ClickedReview: ($) => {
			const candidates = parseMemories($.model.text, AsyncResult.getOrElse($.queries.memory, () => []))
			return candidates.length === 0
				? $.evolve({ error: "No memories found. Put one memory on each line." })
				: $.evolve({ step: "review", candidates, excluded: [], error: null })
		},
		ToggledCandidate: ($, { id, on }) => $.evolve({ excluded: (all) => (on ? all.filter((x) => x !== id) : [...all, id]) }),
		ClickedBack: ($) => $.evolve({ step: "paste" }),
		ClickedImport: ($) => {
			const texts = chosen($.model).map((c) => c.text)
			return texts.length === 0 || $.model.importing ? $.model
				: $.evolve({ importing: true }).run(ImportMemories.make({ bot: $.props.bot.id, texts }).pipe(Command.afterRefetch("3 seconds")))
		},
		RequestedImport: ($, { text }) => {
			const candidates = parseMemories(text, AsyncResult.getOrElse($.queries.memory, () => []))
			const texts = candidates.filter((c) => !c.duplicate).map((c) => c.text)
			return $.evolve({ text, candidates, excluded: [], step: "review", importing: texts.length > 0 })
				.run(ImportMemories.make({ bot: $.props.bot.id, texts }).pipe(Command.afterRefetch("3 seconds")))
		},
		SucceededImportMemories: ($, { count }) => $.evolve({ importing: false, step: "done", imported: count }),
		FailedImportMemories: ($, { reason }) => $.evolve({ importing: false, error: reason }),
	},
	view: (h, model) => {
		const { bot } = h.props
		const picked = chosen(model)
		const stepper = h.ol.attrs({ "aria-label": "Import steps", ...sx(styles.steps) }).children(
			(["paste", "review", "done"] as const).map((step, index) => {
				const at = ["paste", "review", "done"].indexOf(model.step)
				return h.li.key(step).attrs({ "aria-current": model.step === step ? "step" : undefined, ...sx(model.step === step ? styles.stepOn : index < at ? styles.stepDone : null) })
					.children(h.span.attrs(sx(styles.num)).children(index < at ? "✓" : String(index + 1)), ["Add text", "Review", "Imported"][index])
			}),
		)
		const paste = () => h.form.attrs(sx(styles.card)).on("submit", MemoryImportPageMessage.ClickedReview()).children(
			h.label.attrs({ for: "memory-import-text", ...sx(styles.lead) }).children("Paste an export, or notes with one memory on each line."),
			Textarea(h, { style: styles.area }).attrs({ id: "memory-import-text", placeholder: "- Prefers short answers\n- Works from New York" })
				.value(model.text).on("input", ({ value }) => MemoryImportPageMessage.UpdatedText({ text: value })),
			model.error !== null && h.p.attrs({ role: "alert", ...sx(styles.error) }).children(model.error),
			h.div.attrs(sx(styles.row)).children(
				h.div.attrs(sx(styles.group)).children(
					h.label.attrs(sx(...buttonStyle({ size: "sm" }), styles.fileLabel)).children(
						TemplateIcon(h, "folder"), "Choose a file",
						h.input.attrs({ type: "file", accept: ".txt,.md,.json,.csv,text/plain", ...sx(styles.file) }).value("")
							.on("change", ({ files }) => MemoryImportPageMessage.ChoseFiles({ files })),
					),
					Button(h, { size: "sm", emphasis: "ghost" }).on("click", MemoryImportPageMessage.ClickedLoadSample()).children("Use a sample export"),
				),
				Button(h, { tone: "primary", size: "sm", type: "submit" }).attrs({ disabled: model.text.trim() === "" ? "" : undefined }).children("Find memories"),
			),
			model.file !== null && h.p.attrs(sx(styles.note)).children(`From ${model.file}`),
		)
		const review = () => h.div.attrs(sx(styles.card)).children(
			h.p.attrs(sx(styles.lead)).children(`Found ${model.candidates.length} ${model.candidates.length === 1 ? "memory" : "memories"}. Untick any ${bot.name} shouldn't keep.`),
			h.ul.attrs({ "aria-label": "Memories found", ...sx(styles.list) }).children(model.candidates.map((c) => {
				const on = !c.duplicate && !model.excluded.includes(c.id)
				return h.li.key(c.id).children(h.label.attrs(sx(styles.item, !on && styles.skipped)).children(
					h.input.attrs({ type: "checkbox", disabled: c.duplicate ? "" : undefined, ...sx(styles.check) }).checked(on)
						.on("change", ({ checked }) => MemoryImportPageMessage.ToggledCandidate({ id: c.id, on: checked })),
					h.span.children(c.text),
					c.duplicate && h.span.attrs(sx(styles.tag)).children("Already known"),
				))
			})),
			model.error !== null && h.p.attrs({ role: "alert", ...sx(styles.error) }).children(model.error),
			h.div.attrs(sx(styles.row)).children(
				Button(h, { size: "sm" }).on("click", MemoryImportPageMessage.ClickedBack()).children("Back"),
				Button(h, { tone: "primary", size: "sm" }).attrs({ disabled: picked.length === 0 || model.importing ? "" : undefined, "aria-busy": String(model.importing) })
					.on("click", MemoryImportPageMessage.ClickedImport())
					.children(model.importing ? "Importing…" : `Import ${picked.length} ${picked.length === 1 ? "memory" : "memories"}`),
			),
		)
		const done = () => h.div.attrs({ role: "status", ...sx(styles.card, styles.done) }).children(
			h.p.attrs(sx(styles.lead)).children(model.imported === 0
				? `${bot.name} already knew all of these.`
				: `${bot.name} now remembers ${model.imported} more ${model.imported === 1 ? "thing" : "things"}. They're grouped under Imported.`),
			h.a.attrs({ href: botHref("Memory", bot.id), ...sx(...buttonStyle({ tone: "primary", size: "sm" }), styles.link) }).children("Open memory"),
		)
		return h.div.attrs(sx(frame.page)).children(
			PageBar(h, { trail: [{ label: bot.name, href: botHref("Chat", bot.id) }, { label: "Memory", href: botHref("Memory", bot.id) }, { label: "Import" }] }),
			h.div.attrs(sx(frame.scroll)).children(h.div.attrs(sx(styles.body)).children(
				h.h1.attrs(sx(styles.title)).children(`Import memories into ${bot.name}`),
				stepper,
				model.step === "paste" ? paste() : model.step === "review" ? review() : done(),
			)),
		)
	},
})

export const MemoryImportPage = MemoryImportPageNoDeps.pipe(Component.provide(Layer.mergeAll(ListMemory.layer, ImportMemories.layer).pipe(Layer.provide(BotsLive))))
