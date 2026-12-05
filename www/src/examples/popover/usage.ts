import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { buttonStyle } from "../../../../src/Button.ts"
import { Popover, PopoverTrigger } from "../../../../src/Popover.ts"

const Message = UiSchema.TaggedEnum({ ToggledHelp: { open: Schema.Boolean } })

export const Help = (h: Html.H<typeof Message.Type>, open: boolean) => [
	PopoverTrigger(h, { target: "help", style: buttonStyle({ emphasis: "ghost" }) }).children("What's a cycle?"),
	Popover(h, {
		id: "help",
		open,
		label: "Cycles",
		onOpenChange: (open) => Message.ToggledHelp({ open }),
		children: [h.p.children("A cycle is a fixed stretch of time, usually two weeks, that a team plans work into.")],
	}),
]
