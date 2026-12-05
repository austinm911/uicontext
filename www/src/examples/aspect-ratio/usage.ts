import type { Html } from "effect/ui/html"
import { AspectImage } from "../../../../src/AspectRatio.ts"

export const Cover = <M>(h: Html.H<M>, url: string) => AspectImage(h, { ratio: "16 / 9", src: url, alt: "Team offsite, Lisbon", shape: "rounded" })
