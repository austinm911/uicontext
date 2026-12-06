import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { itemUrl } from "../../scripts/catalog.ts"
import { CopyIcon } from "./Copy.ts"

// The install command for a registry item: one line with npx, and a small menu for another
// package manager. The source link beside it is the route for copying files by hand.

const Manager = Schema.Literals(["npm", "pnpm", "yarn", "bun"])
type Manager = typeof Manager.Type
const Message = UiSchema.TaggedEnum({ PickedManager: { manager: Manager } })

const runners: Readonly<Record<Manager, string>> = {
	npm: "npx shadcn@latest add",
	pnpm: "pnpm dlx shadcn@latest add",
	yarn: "yarn dlx shadcn@latest add",
	bun: "bunx --bun shadcn@latest add",
}

export const installCommandFor = (manager: Manager, item: string) => `${runners[manager]} ${itemUrl(item)}`

export const InstallBlock = Html.component({
	name: "InstallBlock",
	props: Schema.Struct({ item: Schema.String }),
	model: Schema.Struct({ manager: Manager }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ manager: "npm" }),
	update: { PickedManager: ($, { manager }) => $.evolve({ manager }) },
	view: (h, { manager }) => {
		const command = installCommandFor(manager, h.props.item)
		return h.div.attr("class", "install-line").children(
			h.code.attr("translate", "no").children(command),
			h.select
				.attrs({ class: "install-manager", "aria-label": "Package manager", "data-copy-skip": "" })
				.value(manager)
				.on("change", ({ value }) => (Manager.literals as ReadonlyArray<string>).includes(value) ? Message.PickedManager({ manager: value as Manager }) : undefined)
				.children(Manager.literals.map((option) => h.option.key(option).attrs({ value: option }).children(option))),
			CopyIcon(h, { key: command, props: { value: command, label: "Copy the install command" } }),
		)
	},
})
