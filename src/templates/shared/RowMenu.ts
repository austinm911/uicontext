import type { Html } from "effect/ui/html"
import { Menu } from "../../Menu.ts"

// A row's "…" menu: where a list keeps what it does now and then, deletes above all. A red button on
// every row shouts the one thing nobody wants to click by accident; behind the menu it's two clicks
// and still red.
//
//   RowMenu(h, {
//     key: `menu-${code.id}`,
//     label: `More for ${code.code}`,
//     items: [{ value: "delete", label: "Delete", tone: "danger" }],
//     picked: (value) => Message.ClickedDelete({ id: code.id }),
//   })

export interface RowMenuItem {
	readonly value: string
	readonly label: string
	readonly tone?: "danger"
}

export const RowMenu = <M>(
	h: Html.H<M>,
	options: {
		readonly key: string
		/** the trigger's name: "More for SUMMER20" */
		readonly label: string
		readonly items: ReadonlyArray<RowMenuItem>
		readonly picked: (value: string) => M
	},
) =>
	Menu(h, {
		key: options.key,
		props: {
			label: options.label,
			iconOnly: true,
			emphasis: "ghost",
			size: "sm",
			align: "end",
			entries: options.items.map((item) => ({ _tag: "Item" as const, value: item.value, label: item.label, ...(item.tone === undefined ? {} : { tone: item.tone }) })),
		},
		onEmit: {
			RequestedPick: ({ value }) => options.picked(value),
			RequestedToggle: () => undefined,
			RequestedPickRadio: () => undefined,
		},
	})
