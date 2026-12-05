import type { Html } from "effect/ui/html"
import { ColorDot } from "../../../../src/ColorDot.ts"

export const ProjectName = <M>(h: Html.H<M>) => h.span.children(ColorDot(h, { color: "#7c3aed" }), " Mobile app")
