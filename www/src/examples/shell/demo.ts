import { Subscription, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schedule, Schema, Stream } from "effect"
import { Button } from "../../../../src/Button.ts"
import { Terminal, type TerminalEntry } from "../../../../src/kit/Shell.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "A test run, as it streams",
	description: "The agent's commands with their output in its own colors. Lines arrive as they're written, a progress bar redraws in place, and each command copies with its output.",
	order: 1,
}

const ESC = "\u001b"
const green = (s: string) => `${ESC}[32m${s}${ESC}[0m`
const red = (s: string) => `${ESC}[31m${s}${ESC}[0m`
const dim = (s: string) => `${ESC}[2m${s}${ESC}[0m`
const bold = (s: string) => `${ESC}[1m${s}${ESC}[0m`

const done: ReadonlyArray<TerminalEntry> = [
	{
		id: "install",
		command: "bun install",
		cwd: "~/billing",
		output: [{ text: `${dim("bun install v1.4.2")}\n\n${green("✓")} 367 packages installed ${dim("[412ms]")}` }],
		exitCode: 0,
	},
	{
		id: "lint",
		command: "bun run lint",
		cwd: "~/billing",
		output: [
			{ text: `${bold("src/invoice/tax.ts")}\n  14:7  ${ESC}[33mwarning${ESC}[0m  'rate' is assigned but never used  no-unused-vars` },
			{ text: `\n${ESC}[33m✖ 1 problem (0 errors, 1 warning)${ESC}[0m` },
		],
		exitCode: 0,
	},
]

// the test run's lines, in the order the runner writes them
const LINES: ReadonlyArray<{ readonly text: string; readonly error?: boolean }> = [
	{ text: dim("bun test v1.4.2") },
	{ text: `\nsrc/invoice/total.test.ts:\n${green("✓")} sums line items ${dim("[0.4ms]")}` },
	{ text: `\n${green("✓")} rounds once on the total ${dim("[0.2ms]")}` },
	{ text: `\n${red("✗")} adds VAT once for EU customers ${dim("[1.1ms]")}`, error: true },
	{ text: `\n  ${red("expect(received).toBe(expected)")}\n  Expected: ${green("120.00")}\n  Received: ${red("144.00")}`, error: true },
	{ text: `\n\nsrc/invoice/pdf.test.ts:\nRendering 40 invoices ${"█".repeat(4)}${"░".repeat(16)} 20%\rRendering 40 invoices ${"█".repeat(12)}${"░".repeat(8)} 60%\rRendering 40 invoices ${"█".repeat(20)} 100%` },
	{ text: `\n${green("✓")} renders every invoice ${dim("[812ms]")}` },
	{ text: `\n\n ${green("211 pass")}\n ${red("1 fail")}\n Ran 212 tests across 18 files. ${dim("[1.94s]")}` },
]

const Message = UiSchema.TaggedEnum({ ReceivedLine: { count: Schema.Number }, ClickedRunAgain: {} })

// Stands in for the shell's output stream: a line every 350ms.
const lines = (run: number) =>
	Subscription.make("test-lines", run, () =>
		Stream.fromIterable(LINES.map((_, i) => i + 1)).pipe(
			Stream.schedule(Schedule.spaced("350 millis")),
			Stream.map((count) => Message.ReceivedLine({ count })),
		),
	)

const styles = stylex.create({
	frame: { display: "grid", gridTemplateRows: "minmax(0, 1fr) auto", gap: space.md, inlineSize: "100%", blockSize: 360 },
})

export const TestRun = Html.component({
	name: "TestRun",
	model: Schema.Struct({ received: Schema.Number, run: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ received: 0, run: 1 }),
	subscriptions: ($) => ($.model.received < LINES.length ? [lines($.model.run)] : []),
	update: {
		ReceivedLine: ($, { count }) => $.evolve({ received: count }),
		ClickedRunAgain: ($) => $.evolve({ received: 0, run: (n) => n + 1 }),
	},
	view: (h, model) => {
		const running = model.received < LINES.length
		return h.div.attrs(sx(styles.frame)).children(
			Terminal(h, {
				label: "Terminal",
				streaming: running,
				entries: [
					...done,
					{ id: `test-${model.run}`, command: "bun test src/invoice", cwd: "~/billing", output: LINES.slice(0, model.received), exitCode: running ? null : 1 },
				],
			}),
			!running && Button(h, { size: "sm" }).on("click", Message.ClickedRunAgain()).children("Run the tests again"),
		)
	},
})
