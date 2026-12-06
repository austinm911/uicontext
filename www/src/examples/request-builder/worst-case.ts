import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { HttpRequest, HttpResponse, RequestBuilder } from "../../../../src/RequestBuilder.ts"
import { sx } from "../../../../src/Sx.ts"
import { longEmail, longTitle } from "../_shared/worst-case.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 52rem)" } })

const variables = { baseUrl: "https://api.northwind-industries-holdings.example.com/v2/procurement/vendors" }

// a long URL with a variable that has no value and 30 params, a token with nowhere to break, a
// header with no name, and a body that isn't JSON
const start: HttpRequest = {
	method: "OPTIONS",
	url: `{{baseUrl}}/{{vendorId}}/invoices?${Array.from({ length: 30 }, (_, i) => `filter_${i + 1}=value_${i + 1}`).join("&")}`,
	headers: [
		{ key: "Authorization", value: `Bearer ${"eyJhbGciOiJIUzI1NiJ9".repeat(12)}`, enabled: true },
		{ key: "X-Northwind-Procurement-Correlation-Identifier", value: "c-4821-retry", enabled: true },
		{ key: "", value: "no name", enabled: false },
		{ key: "Accept-Language", value: "zh-CN, ar-EG;q=0.8", enabled: true },
	],
	body: `{"name": "${longTitle}", "email": "${longEmail}", "note": "🎉 欢迎 مرحبا",`,
}

// a 503 with a long status text, 1.2 MB, 40 headers and a body with one very long line
const response: HttpResponse = {
	status: 503,
	statusText: "Service Unavailable: the upstream vendor registry did not answer in time",
	timeMs: 30_012,
	sizeBytes: 1_284_096,
	headers: [
		["content-type", "application/json; charset=utf-8"],
		["retry-after", "120"],
		...Array.from({ length: 38 }, (_, i): readonly [string, string] => [`x-northwind-trace-${i + 1}`, `trace_${"9f8e7d6c5b4a".repeat(4)}`]),
	],
	body: JSON.stringify({ error: "upstream_timeout", detail: `${"The vendor registry did not answer. ".repeat(20)}`, trace: "9f8e7d6c5b4a".repeat(30) }),
}

const Message = UiSchema.TaggedEnum({ Edited: { request: HttpRequest }, Sent: {} })

export const RequestBuilderWorstCase = Html.component({
	name: "RequestBuilderWorstCase",
	model: Schema.Struct({ request: HttpRequest }),
	message: Message,
}).make({
	init: () => ({ request: start }),
	update: {
		Edited: ($, { request }) => $.evolve({ request }),
		Sent: ($) => $.model,
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			RequestBuilder(h, {
				key: "worst",
				props: { id: "request-worst", label: "List every invoice for a vendor across all Northwind subsidiaries", value: model.request, variables, response },
				onEmit: {
					RequestedChange: ({ value }) => Message.Edited({ request: value }),
					RequestedSend: () => Message.Sent(),
				},
			}),
		),
})

export const example = { title: "Worst case" }
