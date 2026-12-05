import type { Html } from "effect/ui/html"
import { Meter } from "../../../../src/Meter.ts"

export const Seats = <M>(h: Html.H<M>) => Meter(h, { label: "Seats", value: 31, max: 50, valueText: "31 of 50" })
