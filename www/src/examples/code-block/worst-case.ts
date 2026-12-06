import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { CodeBlock } from "../../../../src/CodeBlock.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// A path too long for its header, a token with nowhere to break (scrolled, then wrapped), Arabic and
// Japanese inside the code, a one-character command and a generated file of 10,000 lines.

const styles = stylex.create({ wrap: { display: "grid", gap: space.lg, inlineSize: "min(100%, 40rem)" } })

const token = "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJiYXJ0aG9sb21ldy5maXR6Z2VyYWxkQG5vcnRod2luZC1pbmR1c3RyaWVzLWhvbGRpbmdzLmV4YW1wbGUuY29tIiwid29ya3NwYWNlIjoiYWNtZSJ9.c2lnbmF0dXJlLXRoYXQtbmV2ZXItZW5kcy1hbmQtaGFzLW5vLXNwYWNlcy1hdC1hbGw"

const locales = `export const greetings = {
  ar: "مرحبًا بك في مساحة العمل، يا {name}",
  ja: "ワークスペースへようこそ、{name}さん",
  emoji: "🦊👋",
}
`

const generated = Array.from({ length: 10_000 }, (_, i) => `export const region${i} = { code: "R${i}", vat: ${(i * 7) % 25}.${i % 10} }`).join("\n")

export const CodeBlockWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		CodeBlock(h, {
			key: "scroll",
			props: { code: `curl -H "Authorization: Bearer ${token}" https://api.example.com/v1/invoices`, language: "sh", filename: "packages/billing/scripts/fetch-every-invoice-for-the-northwind-industries-holdings-account.sh" },
		}),
		CodeBlock(h, { key: "wrap", props: { code: `TOKEN=${token}`, language: "sh", wrap: true } }),
		CodeBlock(h, { key: "i18n", props: { code: locales, language: "ts", filename: "locales.ts", lineNumbers: true, highlight: [2] } }),
		CodeBlock(h, { key: "one", props: { code: "w", language: "sh" } }),
		CodeBlock(h, { key: "huge", props: { code: generated, language: "ts", filename: "generated/regions.ts", lineNumbers: true, fold: 8 } }),
	)

export const example = { title: "Worst case" }
