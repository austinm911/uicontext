import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema, Stream } from "effect"
import { LogViewer, type LogLine } from "../../../../src/LogViewer.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const start = Date.parse("2026-12-05T09:14:00.000Z")

// a deploy, written a step at a time; the times and steps are fixed so every visit reads the same
const script: ReadonlyArray<Omit<LogLine, "id" | "time"> & { readonly after: number }> = [
	{ after: 0, level: "info", source: "deploy", message: "Deploy 3f9a2c to production started by Ada Okafor" },
	{ after: 220, level: "debug", source: "build", message: "Restoring cache key node-modules-8e1f… hit" },
	{ after: 1400, level: "info", source: "build", message: "Installing dependencies (1,204 packages)" },
	{ after: 9800, level: "info", source: "build", message: "Compiled 412 modules in 6.2s" },
	{ after: 10120, level: "warn", source: "build", message: "Bundle web/app.js is 812 KB, over the 750 KB budget" },
	{ after: 11800, level: "info", source: "migrate", message: "Running 2 migrations" },
	{ after: 12950, level: "info", source: "migrate", message: "0042_invoice_due_dates.sql applied in 1.1s" },
	{ after: 14010, level: "info", source: "migrate", message: "0043_drop_legacy_plans.sql applied in 0.2s" },
	{ after: 15200, level: "info", source: "rollout", message: "Shifting 10% of traffic to the new version" },
	{ after: 21300, level: "debug", source: "rollout", message: "Health check /healthz → 200 in 41ms (3 of 3 regions)" },
	{ after: 27400, level: "error", source: "api", message: "POST /v1/invoices/send 500: ledger timeout after 30000ms\n    at LedgerClient.post (ledger.ts:88)\n    at sendInvoice (invoices.ts:214)" },
	{ after: 27600, level: "warn", source: "rollout", message: "Error rate 0.8% on the new version, under the 2% limit; carrying on" },
	{ after: 33500, level: "info", source: "rollout", message: "Shifting 50% of traffic to the new version" },
	{ after: 45200, level: "info", source: "rollout", message: "Shifting 100% of traffic to the new version" },
	{ after: 46100, level: "info", source: "deploy", message: "Deploy 3f9a2c finished in 46.1s" },
]

const lineAt = (i: number): LogLine => {
	const step = script[i]!
	return { id: String(i), time: new Date(start + step.after).toISOString(), level: step.level, ...(step.source === undefined ? {} : { source: step.source }), message: step.message }
}

const Message = UiSchema.TaggedEnum({ Wrote: {} })

export const DeployLog = Html.component({
	name: "DeployLog",
	model: Schema.Struct({ count: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ count: 3 }),
	// stands in for the server's stream: the next line, a beat later, until the deploy is done
	subscriptions: ($) => [$.model.count < script.length && Subscription.make("log-tick", Stream.tick("700 millis").pipe(Stream.drop(1), Stream.as(Message.Wrote())))],
	update: {
		Wrote: ($) => $.evolve({ count: Math.min(script.length, $.model.count + 1) }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			LogViewer(h, {
				key: "deploy",
				props: {
					label: "Deploy log",
					lines: Array.from({ length: model.count }, (_, i) => lineAt(i)),
					live: model.count < script.length,
					timeZone: "UTC",
					maxHeight: 300,
				},
			}),
		),
})

export const example = { title: "A deploy, as it runs" }
