import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FormField, inGroup, Input, InputGroup, Select, Textarea } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longTitle } from "../_shared/worst-case.ts"

// a narrow form: a German label, an address with nowhere to break, a long error, Arabic, a huge amount
const styles = stylex.create({
	form: { display: "grid", gap: space.xl, inlineSize: "min(100%, 280px)" },
})

export const InputWorstCase = <M>(h: Html.H<M>) =>
	h.form.attrs({ novalidate: "", ...sx(styles.form) }).children(
		FormField(h, { id: "worst-german", label: germanLabel, description: "Wird an alle Mitglieder des Arbeitsbereichs gesendet, auch an Gäste.", hint: "248/250" }, (attrs) =>
			Input(h).attrs({ ...attrs, autocomplete: "off" }).value("Wöchentliche Zusammenfassung")),
		FormField(h, { id: "worst-email", label: "Email", required: true, error: `${longEmail} is already a member of Northwind Industries Holdings, so they can't be invited again.` }, (attrs) =>
			Input(h, { invalid: true }).attrs({ ...attrs, type: "email", autocomplete: "off" }).value(longEmail)),
		FormField(h, { id: "worst-rtl", label: "الاسم الكامل", optional: true }, (attrs) =>
			Input(h).attrs({ ...attrs, dir: "auto", autocomplete: "off" }).value("نور الهدى عبد الرحمن")),
		FormField(h, { id: "worst-amount", label: "Budget", description: "The most it may spend in one year." }, (attrs) =>
			InputGroup(h, { start: "$", end: "USD" }, Input(h, { style: inGroup }).attrs({ ...attrs, inputmode: "decimal", autocomplete: "off" }).value("1,284,000,000.00"))),
		FormField(h, { id: "worst-select", label: "Project" }, (attrs) =>
			Select(h).attrs(attrs).children(
				h.option.attr("value", "long").children(longTitle),
				h.option.attr("value", "x").children("X"),
			)),
		FormField(h, { id: "worst-summary", label: "Summary", hint: "0/2,000" }, (attrs) =>
			Textarea(h).attrs({ ...attrs, rows: "3" }).value(`${longTitle} 🧾`)),
	)

export const example = { title: "Worst case" }
