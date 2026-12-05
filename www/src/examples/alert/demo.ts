import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Callout } from "../../../../src/Callout.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 30rem)" } })

// a neutral callout is a quiet status; a danger one is an alert, announced at once
export const ConnectionNotes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Callout(h, { title: "Invoices sync every hour" }, "Changes in Northwind Freight's ledger show here within the hour."),
		Callout(h, { tone: "danger", title: "Couldn't reach the ledger" }, "The API key was revoked. Paste a new one in Settings, then sync again."),
	)

export const example = { title: "Information and a failure" }
