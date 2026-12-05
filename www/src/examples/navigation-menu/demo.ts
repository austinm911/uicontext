import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { NavigationMenu } from "../../../../src/NavigationMenu.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	header: {
		display: "flex",
		alignItems: "center",
		gap: space.lg,
		inlineSize: "100%",
		minInlineSize: 0,
		paddingBlock: space.xs,
		paddingInline: space.md,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
	},
	brand: { flexShrink: 0, fontSize: font.sm, fontWeight: 700, color: color.fg },
	nav: { flexGrow: 1, minInlineSize: 0 },
})

// an analytics app's header: Overview, and Reports and Data each open a panel of pages
export const AnalyticsHeader = <M>(h: Html.H<M>) =>
	h.header.attrs(sx(styles.header)).children(
		h.span.attrs(sx(styles.brand)).children("Northwind"),
		h.div.attrs(sx(styles.nav)).children(
			NavigationMenu(h, {
				props: {
					label: "Main",
					current: "#reports/revenue",
					items: [
						{ _tag: "Link", label: "Overview", href: "#overview" },
						{
							_tag: "Group",
							value: "reports",
							label: "Reports",
							links: [
								{ label: "Revenue", href: "#reports/revenue", description: "MRR, expansion and churn by month" },
								{ label: "Retention", href: "#reports/retention", description: "Cohorts by signup month" },
								{ label: "Funnels", href: "#reports/funnels", description: "Where trials drop off" },
								{ label: "Pipeline", href: "#reports/pipeline", description: "Open deals by stage and owner" },
								{ label: "Support", href: "#reports/support", description: "First reply and resolution times" },
								{ label: "Scheduled", href: "#reports/scheduled", description: "Reports emailed every Monday" },
							],
						},
						{
							_tag: "Group",
							value: "data",
							label: "Data",
							links: [
								{ label: "Sources", href: "#data/sources" },
								{ label: "Models", href: "#data/models" },
								{ label: "Sync history", href: "#data/syncs" },
							],
						},
						{ _tag: "Link", label: "Alerts", href: "#alerts" },
					],
				},
			}),
		),
	)

export const example = { title: "An app's header", stage: "fill" }
