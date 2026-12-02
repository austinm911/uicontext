import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Funnel } from "../../../../src/charts/Funnel.ts"
import { sx } from "../../../../src/Sx.ts"
import { trialFunnel } from "../_shared/metrics.ts"

const styles = stylex.create({ frame: { inlineSize: "100%" } })

// From the pricing page to a paid plan in the last 30 days: each step's share of everyone who
// started, and how many dropped between steps.
export const TrialFunnel = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(Funnel(h, { label: "Trial to paid, last 30 days", steps: trialFunnel }))

export const example = { title: "Trial to paid", stage: "fill" }
