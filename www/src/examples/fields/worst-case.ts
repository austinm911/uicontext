import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Item, type Property, ValueView } from "../../../../src/Property.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longFile, longUrl, worstPeople } from "../_shared/worst-data.ts"
import { companyFields } from "./every-kind.ts"

// Every kind of field twice: with its longest realistic value (a German legal name, a trillion
// dollars, a link and an email with nowhere to break, a dozen files and contacts, Chinese and
// Arabic choices, a date far off) and with nothing in it.

const fields: ReadonlyArray<Property> = companyFields.map((field) =>
	field.key === "owner"
		? { ...field, options: worstPeople, empty: "No owner" }
		: field.key === "segments"
			? {
					...field,
					options: [
						{ value: "logistics", label: "Logistics and cold-chain freight forwarding", tone: "orange" as const },
						{ value: "enterprise", label: "Enterprise", tone: "purple" as const },
						{ value: "cn", label: "物流", tone: "blue" as const },
						{ value: "ar", label: "الخدمات اللوجستية", tone: "green" as const },
						{ value: "de", label: germanLabel, tone: "gray" as const },
					],
				}
			: field.key === "contacts"
				? { ...field, options: worstPeople.map((p) => ({ value: p.value, label: p.label })) }
				: field,
)

const worst: Item = {
	id: "co-worst",
	title: "Northwind",
	values: {
		name: "Norddeutsche Kühl- und Tiefkühllogistik Speditionsgesellschaft mit beschränkter Haftung (HRB 104829)",
		arr: 1_284_000_000_000,
		renewal: "2099-12-31",
		stage: "customer",
		segments: ["logistics", "enterprise", "cn", "ar", "de"],
		owner: "christopher",
		signed: false,
		website: longUrl,
		email: longEmail,
		phone: "+49 (0) 89 1234 5678 9012 ext. 104829",
		fit: 0,
		files: Array.from({ length: 12 }, (_, i) => `https://files.example/northwind/${i === 0 ? encodeURIComponent(longFile) : `contract-${i + 1}.pdf`}`),
		contacts: worstPeople.map((p) => p.value),
		deals: 10000,
		health: null,
	},
}

const styles = stylex.create({
	table: { inlineSize: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: font.sm },
	first: { inlineSize: "8rem" },
	head: { paddingBlock: space.sm, paddingInline: space.md, color: color.muted, fontWeight: 500, textAlign: "start" },
	cell: {
		paddingBlock: space.sm,
		paddingInline: space.md,
		borderTopWidth: 1,
		borderTopStyle: "solid",
		borderTopColor: color.line,
		minWidth: 0,
		overflowWrap: "anywhere",
	},
	rowHead: {
		paddingBlock: space.sm,
		paddingInline: space.md,
		borderTopWidth: 1,
		borderTopStyle: "solid",
		borderTopColor: color.line,
		color: color.muted,
		fontWeight: 500,
		textAlign: "start",
	},
})

export const FieldsWorstCase = <M>(h: Html.H<M>) =>
	h.table.attrs(sx(styles.table)).children(
		h.thead.children(
			h.tr.children(
				h.th.attrs({ scope: "col", ...sx(styles.head, styles.first) }).children("Field"),
				h.th.attrs({ scope: "col", ...sx(styles.head) }).children("Longest"),
				h.th.attrs({ scope: "col", ...sx(styles.head) }).children("Empty"),
			),
		),
		h.tbody.children(
			...fields.map((field) =>
				h.tr.key(field.key).children(
					h.th.attrs({ scope: "row", ...sx(styles.rowHead) }).children(field.label),
					h.td.attrs(sx(styles.cell)).children(ValueView(h, { property: field, value: worst.values[field.key] ?? null, locale: "en-US" })),
					h.td.attrs(sx(styles.cell)).children(ValueView(h, { property: field, value: null, labelEmpty: true, locale: "en-US" })),
				),
			),
		),
	)

export const example = { title: "Worst case" }
