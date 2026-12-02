import type { Html } from "@effect/ui/html"
import { Kbd } from "../../../../src/Kbd.ts"

// "mod" is ⌘ on a Mac and Ctrl elsewhere
export const SearchHint = <M>(h: Html.H<M>) => h.p.children("Press ", Kbd(h, "mod+k", { size: "sm" }), " to search.")
