import type { Html } from "effect/ui/html"
import { Callout } from "../../../../src/Callout.ts"

export const ScheduleNote = <M>(h: Html.H<M>) =>
	Callout(h, { title: "Runs every weekday" }, "It starts at 9:00 in the workspace's time zone.")
