import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Callout } from "../../../../src/Callout.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 30rem)" } })

// the tone shows in the dot; a link after the message is the next step
export const WorkflowNotices = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Callout(h, { tone: "warning", href: "#resume", linkLabel: "Resume" }, "Invoice sync is paused."),
		Callout(h, { tone: "danger" }, "Only admins can change spend limits."),
		Callout(h, { tone: "info" }, "Runs every weekday at 9:00."),
		Callout(h, { tone: "success" }, "Reconnected. Replay the run to try the step again."),
	)

export const example = { title: "Tones and a next step", order: 1 }
