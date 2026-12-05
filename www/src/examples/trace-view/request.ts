import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { type Span, TraceView } from "../../../../src/TraceView.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

// one slow page load on the server, opened only to the first level: the N+1 queries hide inside
const spans: ReadonlyArray<Span> = [
	{ id: "req", parent: null, name: "GET /projects/ENG/board", kind: "http", start: 0, duration: 1840, attributes: { status: "200", user: "u_291" } },
	{ id: "auth", parent: "req", name: "check session", kind: "db", start: 4, duration: 12 },
	{ id: "board", parent: "req", name: "load board", kind: "tool", start: 20, duration: 1610 },
	...Array.from({ length: 12 }, (_, i): Span => ({ id: `q${i}`, parent: "board", name: `SELECT issues WHERE column = ${i + 1}`, kind: "db", start: 30 + i * 132, duration: 118 + (i % 3) * 9, attributes: { rows: String(8 + i) } })),
	{ id: "render", parent: "req", name: "render", kind: "tool", start: 1640, duration: 190 },
]

export const SlowRequest = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(TraceView(h, { key: "req", props: { label: "Board request", spans, depth: 1 } }))

export const example = { title: "A slow request, opened one level", description: "`depth` sets how many levels start open. Open load board to see twelve queries, one after another.", order: 1 }
