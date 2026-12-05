import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { EventEditor, EventPopover } from "../../../../src/schedule/EventDetails.ts"
import { type Occurrence, ScheduleEvent } from "../../../../src/schedule/Events.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({ ClosedDetails: {}, ClickedEdit: {}, SavedEvent: { event: ScheduleEvent }, ClosedEditor: {} })

// beside the occurrence a TimeGrid marks as `selected`
export const Details = (h: Html.H<typeof Message.Type>, occurrence: Occurrence, event: ScheduleEvent) =>
	EventPopover(h, { open: true, occurrence, event, timeZone: "America/New_York", onClose: Message.ClosedDetails(), onEdit: Message.ClickedEdit() })

// key it by the event, so a new event starts a fresh draft
export const Editor = (h: Html.H<typeof Message.Type>, event: ScheduleEvent, now: string) =>
	EventEditor(h, {
		key: event.id,
		props: { initial: event, isNew: false, open: true, now },
		onEmit: only({ RequestedSave: ({ event: saved }) => Message.SavedEvent({ event: saved }), RequestedClose: () => Message.ClosedEditor() }),
	})
