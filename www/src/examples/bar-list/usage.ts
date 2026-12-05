import type { Html } from "effect/ui/html"
import { BarList } from "../../../../src/BarList.ts"

export const Pages = <M>(h: Html.H<M>) =>
	BarList(h, { label: "Top pages", items: [{ id: "/", label: "/", value: 18420 }, { id: "/pricing", label: "/pricing", value: 6210 }] })
