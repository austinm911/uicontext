import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"
import { PageHeader } from "../../../../src/PageHeader.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 26rem)" } })

// a long title wraps in balanced lines, and the actions move under it when there's no room beside it
export const LongTitle = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		PageHeader(h, {
			title: "Sign-in link expires before the email arrives for people on corporate mail servers",
			headingLevel: 2,
			actions: [Button(h, { size: "sm" }).children("Subscribe"), Button(h, { size: "sm", tone: "primary" }).children("Assign to me")],
		}),
	)

export const example = { title: "A long title in a narrow column", description: "The title wraps in balanced lines; the actions move under it.", order: 1 }
