import type { Html } from "effect/ui/html"
import { PersonLabel } from "../../../../src/PersonLabel.ts"

export const Owner = <M>(h: Html.H<M>) => PersonLabel(h, { person: { id: "ada", name: "Ada Okafor" }, meta: "Head of Product" })
