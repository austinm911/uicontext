import type { Html } from "@effect/ui/html"
import { Callout } from "../../../../src/Callout.ts"

export const ScheduleNote = <M>(h: Html.H<M>) =>
	Callout(h, "info", [h.strong.children("Runs every weekday"), h.span.children("It starts at 9:00 in the workspace's time zone.")])
