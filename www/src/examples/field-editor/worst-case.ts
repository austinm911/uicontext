import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FieldEditor } from "../../../../src/FieldEditor.ts"
import type { Property } from "../../../../src/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields } from "../_shared/issues.ts"
import { germanLabel, longTitle, longUrl } from "../_shared/worst-data.ts"

// a choice field with a German name, a long description, and 40 choices: a sentence, a German
// compound, a link with nowhere to break, one letter, emoji, Chinese and Arabic
const tones = ["gray", "blue", "green", "orange", "purple", "red"] as const

const labels = [longTitle, germanLabel, longUrl, "x", "🚀", "进行中", "بانتظار مراجعة العميل", "Waiting for the customer's legal team"]

const field: Property = {
	key: "stage",
	label: germanLabel,
	kind: "select",
	description: `Where the request is in review. Each stage has an owner; see ${longUrl} before adding one.`,
	options: Array.from({ length: 40 }, (_, i) => ({
		value: `s${i}`,
		label: labels[i] ?? `Stage ${i + 1}`,
		tone: tones[i % tones.length]!,
	})),
}

const styles = stylex.create({ frame: { inlineSize: "min(100%, 32rem)" } })

export const FieldEditorWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		FieldEditor(h, {
			props: {
				inline: true,
				open: true,
				field,
				fields: [...issueFields, field],
				targets: [{ value: "Companies", label: "Norddeutsche Kühl- und Tiefkühllogistik Kunden" }],
				outcome: null,
				can: ["delete"],
				locale: "en-US",
			},
		}),
	)

export const example = { title: "Worst case" }
