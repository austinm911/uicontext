import type { Html } from "effect/ui/html"
import { Treemap } from "../../../../src/charts/Treemap.ts"

export const Revenue = <M>(h: Html.H<M>) =>
	Treemap(h, { label: "Revenue by product", items: [{ id: "core", label: "Core", value: 820 }, { id: "ai", label: "AI add-on", value: 210 }, { id: "api", label: "API", value: 95 }] })
