import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import type { Line } from "./Highlight.ts"

/** Highlighted lines in a `<pre>`, numbered by CSS. */
export const CodeLines = <M>(
	h: Html.H<M>,
	options: { readonly lines: ReadonlyArray<Line>; readonly lang: string; readonly numbers?: boolean; readonly label?: string },
): View.Content<M> =>
	h.pre
		.attrs({
			class: options.numbers === false ? "code" : "code code--numbered",
			"data-lang": options.lang,
			tabindex: "0",
			"aria-label": options.label,
			translate: "no",
		})
		.children(
			h.code.children(
				options.lines.map((line) =>
					h.span.attr("class", "line").children(
						line.map((token) => (token.kind === "plain" ? token.text : h.span.attr("class", `tk-${token.kind}`).children(token.text))),
					),
				),
			),
		)
