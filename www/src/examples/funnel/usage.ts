import type { Html } from "@effect/ui/html"
import type { ChartDatum } from "../../../../src/charts/Data.ts"
import { Funnel } from "../../../../src/charts/Funnel.ts"

export const TrialFunnel = <M>(h: Html.H<M>, steps: ReadonlyArray<ChartDatum>) =>
	Funnel(h, { label: "Trial to paid, last 30 days", steps })
