import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { FormConfig } from "../../../../src/domain/Record.ts"
import { FormView } from "../../../../src/FormView.ts"
import { sx } from "../../../../src/Sx.ts"
import { issueFields } from "../_shared/issues.ts"
import { germanLabel, longTitle, longUrl, worstPeople } from "../_shared/worst-case.ts"

// a long title and description, questions in German, Chinese and Arabic, help with a link that has
// nowhere to break, hard names to pick from, 40 customers, and answers already long
const fields = issueFields.map((f) =>
	f.key === "assignee"
		? { ...f, options: worstPeople }
		: f.key === "customer"
			? {
					...f,
					options: Array.from({ length: 40 }, (_, i) => ({
						value: `c${i}`,
						label: i === 0 ? "Norddeutsche Kühl- und Tiefkühllogistik GmbH" : i === 1 ? "株式会社ノースウィンド" : i === 2 ? "شركة نورثويند للشحن" : `Customer ${i + 1}`,
					})),
				}
			: f,
)

const form: FormConfig = {
	title: longTitle,
	description: `Tell us what broke, what you expected instead, and who's affected. Attach screenshots or a recording if you can. We read every report; see ${longUrl} for how we triage.`,
	fields: [
		{ key: "title", label: germanLabel, required: true, help: longUrl },
		{ key: "priority", label: "这个问题有多严重？", required: true },
		{ key: "assignee", label: "Who should look at it first, if you know someone on the team already?" },
		{ key: "customer", label: "أي عميل واجه المشكلة؟", help: "اتركه فارغًا إذا وجدته بنفسك." },
		{ key: "impact", label: "Impact", required: true },
		{ key: "estimate", label: "x" },
		{ key: "due", label: "Needed by" },
	],
	defaults: { title: longTitle, estimate: 1_000_000, due: "2099-12-31", customer: ["c0"] },
	submitLabel: "Send the report to the triage team for review",
	success: germanLabel,
}

const styles = stylex.create({ frame: { inlineSize: "min(100%, 36rem)" } })

export const FormViewWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		FormView(h, {
			props: { label: "Report a bug", records: [], fields, view: { layout: "form", form }, outcome: null, locale: "en-US" },
		}),
	)

export const example = { title: "Worst case" }
