import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { TranscriptPlayer } from "../../../../src/TranscriptPlayer.ts"
import { sx } from "../../../../src/Sx.ts"
import { standup, standupAudio } from "../_shared/standup.ts"

const styles = stylex.create({ wrap: { inlineSize: "min(100%, 44rem)" } })

// press Play, or a line's time to hear it; search for "export"
export const Standup = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		TranscriptPlayer(h, { key: "standup", props: { label: "Standup, 4 March", src: standupAudio, segments: standup } }),
	)

export const example = { title: "A recorded standup" }
