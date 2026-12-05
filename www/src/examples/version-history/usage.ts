import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import { type FileVersion, VersionHistory } from "../../../../src/canvas/VersionHistory.ts"

const Message = UiSchema.TaggedEnum({ PickedVersion: { id: Schema.String }, ToggledRun: { first: Schema.String } })

export const History = (h: Html.H<typeof Message.Type>, versions: ReadonlyArray<FileVersion>, now: string) =>
	VersionHistory(h, {
		versions, current: null, open: [], now,
		onCurrentChange: (id) => Message.PickedVersion({ id }),
		onToggleRun: (first) => Message.ToggledRun({ first }),
	})
