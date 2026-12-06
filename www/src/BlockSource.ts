import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Effect, Schema } from "effect"
import { CopyButton } from "../../src/CopyButton.ts"
import { liveRegion, sx } from "../../src/Sx.ts"
import { sourceHref } from "./components.ts"

const sources = import.meta.glob<string>(["../../src/blocks/**/*.ts", "../../src/templates/**/*.ts"], { query: "?raw", import: "default" })

/** The files a template installs, relative to its folder: "App.ts", "pages/IssuesPage.ts". */
export const templateFiles = (dir: string): Array<string> => {
	const prefix = `../../src/templates/${dir}/`
	return Object.keys(sources).filter((path) => path.startsWith(prefix) && path !== `${prefix}template.ts`).map((path) => path.slice(prefix.length))
}
/** A block's or template's file, as written: "src/blocks/Dashboard.ts". */
export const sourceText = (path: string): Promise<string> =>
	sources[`../../${path}`]?.() ?? Promise.reject(new Error(`No source at ${path}.`))

const Message = UiSchema.TaggedEnum({ Loaded: { source: Schema.String }, Failed: {} })
const LoadSource = Command.make("uicontext/LoadBlockSource", { args: { path: Schema.String } }, ({ path }) => {
	const load = sources[`../../${path}`]
	return load === undefined ? Effect.succeed(Message.Failed()) : Effect.tryPromise(load).pipe(
		Effect.match({ onSuccess: (source) => Message.Loaded({ source }), onFailure: () => Message.Failed() }),
	)
})

export const BlockSource = Html.component({
	name: "BlockSource",
	props: Schema.Struct({ path: Schema.String }),
	model: Schema.Struct({ source: Schema.NullOr(Schema.String), failed: Schema.Boolean }),
	message: Message,
	restore: false,
}).make({
	init: ($) => $.set({ source: null, failed: false }).run(LoadSource.make({ path: $.props.path })),
	update: {
		Loaded: ($, { source }) => $.evolve({ source }),
		Failed: ($) => $.evolve({ failed: true }),
	},
	view: (h, { source, failed }) => h.div.attr("class", "block-source").children(
		// the status stays once the source is in, empty and out of the way
		h.p.attrs({ role: "status", class: source === null ? "preview-wait" : sx(liveRegion.quiet).class }).children(source !== null ? null : failed
			? ["Couldn’t load this file. ", h.a.attr("href", sourceHref(h.props.path)).children("View source on GitHub")] : "Loading source…"),
		source !== null && h.div.children(
				h.div.attr("class", "block-source-copy").children(CopyButton(h, {
					props: { value: source, label: "Copy code", accessibleName: "Copy code" },
				})),
				h.pre.attrs({ class: "block-code", tabindex: "0", "aria-label": h.props.path }).children(h.code.children(source)),
			),
	),
})
