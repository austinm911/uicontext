import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { CodeBlock } from "../../../../src/CodeBlock.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 40rem)" } })

const source = `import { Effect, Schedule } from "effect"

// retry a webhook delivery: three tries, a second apart, then give up
export const deliver = (url: string, body: unknown) =>
  Effect.tryPromise(() => fetch(url, { method: "POST", body: JSON.stringify(body) })).pipe(
    Effect.retry(Schedule.spaced("1 second").pipe(Schedule.compose(Schedule.recurs(3)))),
    Effect.timeout("10 seconds"),
  )
`

// an API guide's example: a file name, numbered lines and the two lines the text talks about
export const WebhookExample = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		CodeBlock(h, { props: { code: source, language: "ts", filename: "deliver.ts", lineNumbers: true, highlight: [6, 7] } }),
	)

export const example = { title: "A file, with lines marked" }
