import type { Html } from "effect/ui/html"
import { ShowMore } from "../../../../src/ShowMore.ts"

export const Footer = <M>(h: Html.H<M>, shown: number, loading: boolean, more: M) =>
	ShowMore(h, { shown, total: 134, noun: "order", step: 20, loading, onMore: more })
