import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Chip, ChipList } from "../../../../src/Chip.ts"

const Message = UiSchema.TaggedEnum({ ClearedStatus: {}, ToggledRemote: {} })

export const Filters = (h: Html.H<typeof Message.Type>, remote: boolean) =>
	ChipList(h, { label: "Filters" }, [
		Chip(h, { label: "Status: Open", onRemove: Message.ClearedStatus() }),
		Chip(h, { label: "Remote", selected: remote, onPress: Message.ToggledRemote() }),
	])
