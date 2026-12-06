import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type DeliverableContent, type DeliverableSlide, DeliverableViewer } from "../../../../src/Deliverable.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

export const example = {
	title: "Worst case",
	description: "A 240-slide deck with a long name, long titles, an unbroken URL, Arabic and Japanese and huge numbers; a spreadsheet of 1,284 rows with long tab names; an empty document.",
	stage: "fill",
}

const filler: ReadonlyArray<DeliverableSlide> = Array.from({ length: 235 }, (_, i) => ({ title: `Region ${i + 1}`, bullets: ["Flat on last quarter."] }))

const deck: DeliverableContent = {
	_tag: "Slides",
	slides: [
		{ title: longTitle, cover: true, subtitle: "Aleksandra Wiśniewska-Kowalczyk, Christopher Alexander Montgomery III" },
		{
			eyebrow: "Benachrichtigungseinstellungen", title: longTitle,
			stats: [{ value: "$1,284,567,890.12", label: "Annual recurring revenue across every region and every subsidiary" }, { value: "0", label: "Churn" }, { value: "99.999%", label: "Uptime" }],
			source: longUrl,
		},
		{
			title: "Revenue by quarter",
			chart: { label: "Revenue by quarter", bars: [{ label: "Q1 2026 (restated after the audit)", value: 0, display: "$0" }, { label: "Q2", value: 1_284_567_890, display: "$1,284,567,890", highlight: true }, { label: "Q3", value: 1, display: "$1" }] },
			notes: [{ label: "Risks", text: longTitle }, { label: "🚩", text: longUrl }],
		},
		{ title: "خطة الحساب للربع الرابع", bullets: ["زيادة الإيرادات بنسبة ١٢٪", "تقليل التكاليف التشغيلية", longUrl] },
		{ title: "第四四半期のアカウントプラン", bullets: ["売上を十二パーセント増やす", "運用コストを削減する"] },
		...filler,
	],
}

const sheet: DeliverableContent = {
	_tag: "Sheet",
	sheets: [
		{
			name: "Invoices with parenthetical registration numbers (FY2026, restated)",
			columns: [
				{ label: "Customer legal entity" , width: 40 }, { label: "Amount", align: "end" }, { label: "Due", align: "end" }, { label: "Notes", width: 30 },
			],
			rows: [
				["Northwind Industries Holdings (Registration No. HRB 123456789, Amtsgericht München)", "$1,284,567,890.12", "Dec 31, 2099", longUrl],
				["王秀英有限公司", "¥98,765,432", "2026/12/01", "請求書を送付済み"],
				["شركة نور الهدى", "١٬٢٨٤٫٠٠ ر.س", "٢٠٢٦/١٢/٠١", "تم الإرسال"],
				["J", "$0.00", "", ""],
				...Array.from({ length: 1_280 }, (_, i) => [`Customer ${i + 5}`, "$1,200.00", "Jan 1, 2027", ""]),
			],
			total: ["Total", "$1,286,105,890.12", "", ""],
			marks: [{ row: 0, tone: "danger" }, { row: 3, tone: "warning" }],
		},
		{ name: "Benachrichtigungseinstellungen", columns: [{ label: "A" }], rows: [] },
		{ name: "📊", columns: [{ label: "A" }], rows: [["1"]] },
	],
}

const empty: DeliverableContent = { _tag: "Document", pages: [] }

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", gap: space.lg, width: "100%" },
	viewer: { height: 460, borderRadius: corner.card, overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	short: { height: 220 },
})

export const DeliverableViewerWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		h.div.attrs(sx(styles.viewer)).children(DeliverableViewer(h, {
			key: "deck",
			props: { id: "deck", name: longFile.replace(/\.pdf$/u, ".pptx"), content: deck, initialPage: 239, changed: [0, 1, 2, 3, 4, 239] },
		})),
		h.div.attrs(sx(styles.viewer)).children(DeliverableViewer(h, {
			key: "sheet",
			props: { id: "sheet", name: "Invoices-FY2026-restated-after-the-audit-final-final-v12.xlsx", content: sheet },
		})),
		h.div.attrs(sx(styles.viewer, styles.short)).children(DeliverableViewer(h, {
			key: "empty",
			props: { id: "empty", name: "Untitled", content: empty },
		})),
	)
