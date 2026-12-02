import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { NoticeView, StatusBadge } from "../../../../src/kit/Status.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: 12, inlineSize: "min(100%, 32rem)" },
	row: { display: "flex", flexWrap: "wrap", gap: 8 },
})

export const RunStatuses = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		h.div.attrs(sx(styles.row)).children(
			StatusBadge(h, { tone: "neutral", label: "Queued" }),
			StatusBadge(h, { tone: "info", label: "Running" }),
			StatusBadge(h, { tone: "warning", label: "Waiting for approval" }),
			StatusBadge(h, { tone: "success", label: "Succeeded" }),
			StatusBadge(h, { tone: "danger", label: "Failed" }),
		),
		// a refusal is announced as an alert; the rest politely
		NoticeView(h, { tone: "warning", text: "Invoice sync is paused.", href: "#resume", linkLabel: "Resume" }),
		NoticeView(h, { tone: "danger", text: "Only admins can change spend limits." }),
		NoticeView(h, { tone: "info", text: "Runs every weekday at 9:00." }),
	)

export const example = { title: "Run statuses and notices" }
