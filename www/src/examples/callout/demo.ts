import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Callout } from "../../../../src/Callout.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ stack: { display: "grid", gap: 12, inlineSize: "min(100%, 30rem)" } })

// info is read as a note; error is announced at once
export const ConnectionNotes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Callout(h, "info", [
			h.strong.children("Invoices sync every hour"),
			h.span.children("Changes in Northwind Freight's ledger show here within the hour."),
		]),
		Callout(h, "error", [
			h.strong.children("Couldn't reach the ledger"),
			h.span.children("The API key was revoked. Paste a new one in Settings, then sync again."),
		]),
	)

export const example = { title: "Information and a failure" }
