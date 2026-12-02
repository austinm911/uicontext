import type { Html } from "@effect/ui/html"
import { Avatar } from "../../../../src/Avatar.ts"

export const Owner = <M>(h: Html.H<M>) =>
	Avatar(h, { id: "ada", name: "Ada Lovelace", presence: "active", size: "md" })
