import type { Html } from "@effect/ui/html"
import { ProgressRing } from "../../../../src/charts/Radial.ts"

export const SeatsRing = <M>(h: Html.H<M>, used: number, seats: number) =>
	ProgressRing(h, { label: "Seats used", value: used, max: seats, caption: "of seats" })
