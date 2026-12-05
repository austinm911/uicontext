import type { Html } from "effect/ui/html"
import { TranscriptPlayer, type TranscriptSegment } from "../../../../src/TranscriptPlayer.ts"

export const Recording = <M>(h: Html.H<M>, src: string, segments: ReadonlyArray<TranscriptSegment>) =>
	TranscriptPlayer(h, { props: { label: "Customer call", src, segments } })
