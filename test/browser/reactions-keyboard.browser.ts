import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Reaction, Reactions, toggleReaction } from "../../src/kit/Reactions.ts"
import { find, mount, until } from "./harness.ts"

// The Reactions picker from the keyboard: opening it focuses the reader's own reaction, arrows move
// by one and by a row, Home and End go to the ends, the grid is one Tab stop, and Enter picks.

const Message = UiSchema.TaggedEnum({
	Toggled: { emoji: Schema.String, on: Schema.Boolean },
	ToggledPicker: { open: Schema.Boolean },
})

const Host = Html.component({
	name: "ReactionsKeyboardHost",
	model: Schema.Struct({ reactions: Schema.Array(Reaction), open: Schema.Boolean }),
	message: Message,
}).make({
	init: () => ({ reactions: [{ emoji: "🎉", count: 2, mine: true, names: ["Ada Lovelace", "Ben Okafor"] }], open: false }),
	update: {
		Toggled: ($, { emoji, on }) => $.evolve({ reactions: (all) => toggleReaction(all, emoji, on, "Ada Lovelace"), open: false }),
		ToggledPicker: ($, { open }) => $.evolve({ open }),
	},
	view: (h, model) =>
		h.div.children(
			Reactions(h, {
				reactions: model.reactions,
				onToggle: (emoji, on) => Message.Toggled({ emoji, on }),
				picker: { id: "react-keyboard", open: model.open, onOpenChange: (open) => Message.ToggledPicker({ open }) },
			}),
		),
})

let dispose = async () => {}
afterEach(() => dispose())

const focused = () => document.activeElement?.getAttribute("aria-label") ?? ""

it("moves through the emoji with arrows, Home and End, and picks with Enter", async () => {
	const mounted = mount(Host, {})
	dispose = mounted.dispose
	const trigger = await find<HTMLButtonElement>(mounted.root, 'button[aria-label="Add a reaction"]')
	trigger.focus()
	await userEvent.keyboard("{Enter}")
	await until(() => focused() === "React with 🎉", "the reader's own reaction takes focus")
	const grid = await find(mounted.root, '[role="group"][aria-label="Pick a reaction"]')
	expect([...grid.querySelectorAll("button")].filter((b) => b.tabIndex === 0)).toHaveLength(1)
	await userEvent.keyboard("{ArrowRight}")
	expect(focused()).toBe("React with 👀")
	await userEvent.keyboard("{ArrowDown}")
	// six to a row: down from the fourth is the tenth
	expect(focused()).toBe("React with 💯")
	await userEvent.keyboard("{ArrowUp}{ArrowLeft}")
	expect(focused()).toBe("React with 🎉")
	await userEvent.keyboard("{End}")
	expect(focused()).toBe("React with 👎")
	await userEvent.keyboard("{Home}")
	expect(focused()).toBe("React with 👍")
	await userEvent.keyboard("{ArrowLeft}")
	expect(focused()).toBe("React with 👍")
	await userEvent.keyboard("{ArrowRight}{Enter}")
	await until(() => mounted.root.textContent?.includes("❤️1") === true, "Enter adds the reaction")
})
