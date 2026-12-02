import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type { ComputerControl } from "../../../../src/kit/Computer.ts"
import { ComputerView } from "../../../../src/kit/Computer.ts"

const Message = UiSchema.TaggedEnum({ TookControl: {}, ReturnedControl: {}, Reconnected: {} })

// your app owns who drives and the machine's state; the view asks for changes
export const AgentScreen = (h: Html.H<typeof Message.Type>, frame: string, control: ComputerControl) =>
	ComputerView(h, {
		props: {
			id: "vm-1",
			label: "Ledger bot's browser",
			state: "live",
			source: { _tag: "Image", src: frame },
			control,
			can: ["take", "return", "reconnect"],
			timeZone: "Europe/London",
		},
		onEmit: {
			RequestedTakeControl: () => Message.TookControl(),
			RequestedReturnControl: () => Message.ReturnedControl(),
			RequestedReconnect: () => Message.Reconnected(),
			RequestedStartRecording: () => undefined,
			RequestedStopRecording: () => undefined,
			RequestedAction: () => undefined,
		},
	})
