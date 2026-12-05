import type { Html } from "effect/ui/html"
import { Separator } from "../../../../src/Separator.ts"

export const Or = <M>(h: Html.H<M>) => Separator(h, { label: "or" })
