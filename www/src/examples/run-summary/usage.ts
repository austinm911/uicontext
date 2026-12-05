import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { RunSummary } from "../../../../src/kit/RunSummary.ts"

const Message = UiSchema.TaggedEnum({ ToggledRun: { id: Schema.String, open: Schema.Boolean } })

// "Worked for 2m 30s" once done; whether it's open is yours
export const Run = (h: Html.H<typeof Message.Type>, open: boolean) =>
	RunSummary(h, {
		seconds: 150,
		running: false,
		receipts: [{ id: "r1", kind: "browser", text: "Opened the pricing page", actions: ["Navigate to URL", "Click"] }],
		open,
		onOpenChange: (isOpen) => Message.ToggledRun({ id: "run-1", open: isOpen }),
	})
