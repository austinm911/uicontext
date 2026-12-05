import type { Html } from "effect/ui/html"
import { KeyHints } from "../../../../src/KeyHints.ts"

export const Footer = <M>(h: Html.H<M>) =>
	KeyHints(h, { hints: [{ keys: ["up", "down"], label: "Move" }, { keys: "enter", label: "Open" }, { keys: "esc", label: "Close" }] })
