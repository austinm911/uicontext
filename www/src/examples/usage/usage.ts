import type { Html } from "@effect/ui/html"
import { UsageMeter } from "../../../../src/kit/Usage.ts"

export const TaskMeter = <M>(h: Html.H<M>, used: number) =>
	UsageMeter(h, {
		label: "Tasks",
		used,
		limit: 20_000,
		unit: "tasks",
		period: "this period",
		resets: "Resets Dec 1",
		atLimit: "Runs pause until Dec 1. Running work finishes.",
	})
