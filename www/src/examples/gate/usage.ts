import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Gate } from "../../../../src/kit/Gate.ts"

const Message = UiSchema.TaggedEnum({ ClickedUpgrade: {} })

export const SeatLimit = (h: Html.H<typeof Message.Type>, used: number, limit: number) =>
	Gate(h, {
		props: {
			feature: "Inviting members",
			kind: "limit",
			limit: { used, limit, unit: "seats" },
			needs: "more seats",
			action: { label: "Add seats" },
		},
		onEmit: { RequestedAction: () => Message.ClickedUpgrade(), RequestedSecondary: () => undefined },
	})
