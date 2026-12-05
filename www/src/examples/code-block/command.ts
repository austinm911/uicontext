import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { CodeBlock } from "../../../../src/CodeBlock.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ wrap: { display: "grid", gap: space.lg, inlineSize: "min(100%, 40rem)" } })

// a setup guide's steps: commands to paste, and the JSON they print
export const SetupCommands = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		CodeBlock(h, { key: "cmd", props: { code: "npx acme login --workspace northwind --region eu-central-1", language: "sh" } }),
		CodeBlock(h, {
			key: "json",
			props: {
				code: `{\n  "workspace": "northwind",\n  "region": "eu-central-1",\n  "seats": 48,\n  "sso": true\n}`,
				language: "json",
				filename: "acme.config.json",
			},
		}),
	)

export const example = {
	title: "Commands and JSON",
	description: "Without a file name, Copy sits in the corner. Long lines scroll sideways; `wrap` wraps them instead.",
	order: 1,
}
