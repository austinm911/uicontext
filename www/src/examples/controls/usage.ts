import type { Html } from "@effect/ui/html"
import { button, field } from "../../../../src/Controls.ts"
import { sx } from "../../../../src/Sx.ts"

export const NameInput = <M>(h: Html.H<M>) => h.input.attrs({ "aria-label": "Name", ...sx(field.input) })

export const SaveButton = <M>(h: Html.H<M>) => h.button.attrs({ type: "submit", ...sx(button.base, button.primary) }).children("Save")
