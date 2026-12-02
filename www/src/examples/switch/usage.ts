import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Switch } from "../../../../src/Switch.ts"

const Message = UiSchema.TaggedEnum({ ToggledDigest: { checked: Schema.Boolean } })

export const DigestSwitch = (h: Html.H<typeof Message.Type>, digest: boolean) =>
	Switch(h, {
		checked: digest,
		label: "Weekly digest",
		onToggle: (checked) => Message.ToggledDigest({ checked }),
	})
