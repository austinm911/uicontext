import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ModePicker } from "../../../../src/kit/ModePicker.ts"

const Message = UiSchema.TaggedEnum({ PickedMode: { mode: Schema.String } })

// the mode is yours: pass the current one, store what the menu asks for
export const Mode = (h: Html.H<typeof Message.Type>, mode: string) =>
	ModePicker(h, {
		modes: [
			{ id: "work", label: "Work", description: "Does the task in your apps" },
			{ id: "ask", label: "Ask", description: "Answers; changes nothing" },
		],
		value: mode,
		onPick: (picked) => Message.PickedMode({ mode: picked }),
	})
