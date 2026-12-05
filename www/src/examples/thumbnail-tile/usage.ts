import type { Html } from "effect/ui/html"
import { ThumbnailTile } from "../../../../src/ThumbnailTile.ts"

export const File = <M>(h: Html.H<M>) => ThumbnailTile(h, { name: "Floor plan.pdf", meta: "1.2 MB", href: "/files/42" })
