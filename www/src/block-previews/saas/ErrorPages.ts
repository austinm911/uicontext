import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { NoAccess, StatusPage } from "../../../../src/blocks/saas/StatusPages.ts"
import { accepted, Outcome, pending } from "../../../../src/domain/Outcome.ts"
import { Select } from "../../../../src/FormControls.ts"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, space } from "../../../../src/tokens.stylex.ts"
import { brand, previewState, Settle, worstCase } from "./sample.ts"
import { only } from "../../../../src/Emit.ts"

// The five error pages in one preview, one at a time: `?state=server-error` opens on that one.

const Page = Schema.Literals(["not-found", "server-error", "maintenance", "offline", "no-access"])
type Page = typeof Page.Type
const pages: ReadonlyArray<{ readonly value: Page; readonly label: string }> = [
	{ value: "not-found", label: "404" },
	{ value: "server-error", label: "500" },
	{ value: "maintenance", label: "Maintenance" },
	{ value: "offline", label: "Offline" },
	{ value: "no-access", label: "No access" },
]

const styles = stylex.create({
	root: { display: "grid", gridTemplateRows: "auto minmax(0, 1fr)", minHeight: "100%", backgroundColor: color.panel },
	picker: { display: "flex", justifyContent: "center", paddingBlock: space.lg, paddingInline: space.xl, borderBlockEndWidth: 1, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	// the five names don't fit a phone's width: there a select stands in for the segments
	wide: { display: { default: "flex", "@media (max-width: 479px)": "none" } },
	narrow: { display: { default: "none", "@media (max-width: 479px)": "block" }, inlineSize: "100%" },
})

const Message = UiSchema.TaggedEnum({
	PickedPage: { page: Schema.String },
	RequestedRetry: {},
	RequestedAccess: {},
	CompletedRetry: { request: Schema.String },
	CompletedAccess: { request: Schema.String },
})

const settle = <A>(request: string, map: (request: string) => A, ms: number) => Settle.make({ request, ms }).pipe(Command.map(map))
const first = previewState("not-found")

export const ErrorPagesPreview = Html.component({
	name: "ErrorPagesPreview",
	model: Schema.Struct({ page: Page, retrying: Schema.Boolean, access: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ page: Schema.is(Page)(first) ? first : "not-found", retrying: false, access: null }),
	update: {
		PickedPage: ($, { page }) => (Schema.is(Page)(page) ? $.evolve({ page }) : $.model),
		RequestedRetry: ($) => $.evolve({ retrying: true }).run(settle("retry", (request) => Message.CompletedRetry({ request }), 1200)),
		CompletedRetry: ($) => $.evolve({ retrying: false }),
		RequestedAccess: ($) => $.evolve({ access: pending("access") }).run(settle("access", (request) => Message.CompletedAccess({ request }), 900)),
		CompletedAccess: ($, { request }) => $.evolve({ access: accepted(request) }),
	},
	view: (h, { page, retrying, access }) =>
		h.div.attrs(sx(styles.root)).children(
			h.div.attrs(sx(styles.picker)).children(
				SegmentedControl(h, { label: "Error page", value: page, options: pages, size: "sm", style: styles.wide, onChange: (value) => Message.PickedPage({ page: value }) }),
				Select(h, { style: styles.narrow })
					.attrs({ "aria-label": "Error page" })
					.on("change", ({ value }) => Message.PickedPage({ page: value }))
					.children(pages.map((option) => h.option.key(option.value).attrs({ value: option.value, selected: option.value === page ? "" : undefined }).children(option.label))),
			),
			page === "no-access"
				? NoAccess(h, {
						key: "no-access",
						props: {
							brand,
							resource: worstCase ? "Consolidated Logistics Holdings — North American Freight Operations quarterly plan" : "Q4 roadmap",
							workspace: "Larkspur Studio",
							signedInAs: worstCase ? "maximiliana.oyelaran-featherstonehaugh@consolidated-logistics-holdings.example" : "ada.reyes@mailbox.example",
							owner: "Marcus Chen",
							requested: previewState("") === "requested" ? "You asked 2 days ago" : null,
							homeHref: "#home",
							switchAccountHref: "#switch",
							outcome: access,
						},
						onEmit: { RequestedAccess: () => Message.RequestedAccess() },
					})
				: StatusPage(h, {
						key: page,
						props: {
							kind: page,
							brand,
							homeHref: "#home",
							reference: "req_7f3c9a1e·2026-12-01T15:30Z",
							until: "2:00 PM UTC, in about 25 minutes",
							reason: "We’re moving to faster databases.",
							statusHref: "#status",
							supportHref: "#support",
							retrying,
						},
						onEmit: only({ RequestedRetry: () => Message.RequestedRetry() }),
					}),
		),
})
