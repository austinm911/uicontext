import { Component, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { itemUrl } from "../../scripts/catalog.ts"
import { CodeLines } from "./Code.ts"
import { CopyIcon } from "./Copy.ts"
import { highlightShell } from "./Highlight.ts"
import { TrackIndicator } from "./Motion.ts"

// The install command for a registry item, for the reader's package manager, or the files to copy by
// hand: the packages to install, then every file's full text, at the path the CLI would write it.

const Manager = Schema.Literals(["pnpm", "npm", "yarn", "bun", "manual"])
type Manager = typeof Manager.Type
const Message = UiSchema.TaggedEnum({ ClickedManager: { manager: Manager } })

const ManualFiles = Component.lazy("ManualFiles", () => import("./ManualFiles.ts").then((m) => m.ManualFiles))

const runners: Readonly<Record<Exclude<Manager, "manual">, string>> = {
	pnpm: "pnpm dlx shadcn@latest add",
	npm: "npx shadcn@latest add",
	yarn: "yarn dlx shadcn@latest add",
	bun: "bunx --bun shadcn@latest add",
}

export const installCommandFor = (manager: Exclude<Manager, "manual">, item: string) => `${runners[manager]} ${itemUrl(item)}`

export const InstallBlock = Html.component({
	name: "InstallBlock",
	props: Schema.Struct({
		item: Schema.String,
		/** the files the item installs, for the Manual tab; none hides it */
		files: Schema.optional(Schema.Array(Schema.String)),
		dependencies: Schema.optional(Schema.Array(Schema.String)),
	}),
	model: Schema.Struct({ manager: Manager }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ manager: "pnpm" }),
	update: { ClickedManager: ($, { manager }) => $.evolve({ manager }) },
	view: (h, { manager }) => {
		const { item, files = [], dependencies = [] } = h.props
		const managers: ReadonlyArray<Manager> = files.length === 0 ? ["pnpm", "npm", "yarn", "bun"] : ["pnpm", "npm", "yarn", "bun", "manual"]
		const shown = managers.includes(manager) ? manager : "pnpm"
		const packages = `npm install ${dependencies.join(" ")}`
		const command = shown === "manual" ? packages : installCommandFor(shown, item)
		const tab = (id: string) => h.id("tab", id)
		const panel = h.id("panel")
		const fallback = (result: { readonly _tag: string }) => h.p.attrs({ role: "status", class: "preview-wait preview-wait--code" }).children(
			result._tag === "Failure" ? "Couldn’t load the files. Reload to retry." : "Loading the files…",
		)
		return h.div.attr("class", "install").children(
			h.div.attr("class", "install-head").children(
				h.div.attrs({ class: "seg-tabs seg-tabs--plain", role: "tablist", "aria-label": "Package manager" })
					.onMount(TrackIndicator({}))
					.children(managers.map((option) =>
						h.button.key(option).attrs({
							type: "button",
							role: "tab",
							id: tab(option),
							"aria-selected": `${option === shown}`,
							"aria-controls": panel,
							tabindex: option === shown ? "0" : "-1",
						}).on("click", Message.ClickedManager({ manager: option })).children(option === "manual" ? "Manual" : option),
					)),
				CopyIcon(h, { key: command, props: { value: command, label: shown === "manual" ? "Copy the package install command" : "Copy the install command" } }),
			),
			h.div.attrs({ id: panel, role: "tabpanel", "aria-labelledby": tab(shown), class: "install-body" }).children(
				shown === "manual"
					? h.div.attr("class", "install-manual").children(
						h.p.children("Install the packages it uses:"),
						CodeLines(h, { lines: highlightShell(packages), lang: "sh", numbers: false, label: "Package install command" }),
						h.p.children(
							"Then copy each file into your project, at the path shown. Pin ", h.code.children("effect"), " to the version on the ",
							h.a.attr("href", "/docs/installation").children("Installation"), " page.",
						),
						ManualFiles(h, { key: item, props: { files }, fallback }),
					)
					: CodeLines(h, { lines: highlightShell(command), lang: "sh", numbers: false, label: "Install command" }),
			),
		)
	},
})
