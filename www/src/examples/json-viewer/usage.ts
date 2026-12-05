import type { Html } from "effect/ui/html"
import { JsonViewer } from "../../../../src/JsonViewer.ts"

export const Response = <M>(h: Html.H<M>, body: unknown) =>
	JsonViewer(h, { props: { label: "Response", value: body, depth: 2, searchable: true } })
