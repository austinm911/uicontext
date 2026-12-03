import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { type ChangedFileStat, ChangeSummary } from "../../../../src/kit/ChangeSummary.ts"

const Message = UiSchema.TaggedEnum({ ReviewedTurn: {}, OpenedTurnFile: { path: Schema.String } })

// at the end of a turn: Review opens the whole change, a file opens its own diff
export const TurnChanges = (h: Html.H<typeof Message.Type>, turn: string, files: ReadonlyArray<ChangedFileStat>) =>
	ChangeSummary(h, {
		key: turn,
		props: { id: turn, files },
		onEmit: { RequestedReview: () => Message.ReviewedTurn(), RequestedOpen: ({ path }) => Message.OpenedTurnFile({ path }) },
	})
