import type { Html } from "effect/ui/html"
import { SparkBars } from "../../../../src/charts/SparkBars.ts"

export const Deploys = <M>(h: Html.H<M>) => SparkBars(h, { label: "Deploys, last 14 days", values: [3, 5, 2, 0, 0, 4, 6, 3, 7, 2, 0, 0, 5, 4] })
